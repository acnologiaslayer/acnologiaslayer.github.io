---
slug: build-a-cheap-llm-router-with-litellm-in-python
title: Build a Cheap LLM Router With LiteLLM in Python
description: Route easy prompts to a cheap model and hard ones to a strong model with the LiteLLM Router, plus fallbacks, cost logging and offline tests.
date: 2026-12-04
tags: Guide, AI, LLM
---

Most LLM traffic I see in real products is boring. Someone asks for a summary, a label, a rewrite, a one-line answer. Sending all of that to the most capable model you can afford is like routing every HTTP request through your slowest, most expensive service because a few of them need it.

By the end of this guide you will have a small Python router that looks at each request, sends easy ones to a cheap model and hard ones to a strong model, falls back automatically when a provider fails, and logs what every call cost. It is under 100 lines, built on the LiteLLM Router, and you can test all of it offline without spending a cent.

I wrote and ran this against LiteLLM 1.112.1 on Python 3.13. LiteLLM moves fast, so check the version you install.

## What you need

- Python 3.10 or newer (I used 3.13). The type hints use the `dict | None` syntax.
- An API key for at least one provider. The examples use OpenAI for both tiers and Anthropic as a backup, but any provider LiteLLM supports works.
- A virtual environment, so LiteLLM's dependencies stay out of your system Python.
- Ten minutes and a rough idea of what "hard" means for your traffic.

## Step 1: Install LiteLLM

Create a project folder and a virtual environment, then install from PyPI, which is the official install method.

```bash
mkdir model-router && cd model-router
python3 -m venv .venv
source .venv/bin/activate
pip install litellm
pip show litellm | head -2
```

LiteLLM reads the standard environment variable for each provider. Keep keys out of your code, and out of your shell history too: typing `export OPENAI_API_KEY=...` with the real value puts it in `~/.bash_history`. Read them with a silent prompt instead, or load them from your secret manager. These `read` flags are for bash. zsh uses a different syntax for the prompt.

```bash
read -rs -p "OpenAI key: " OPENAI_API_KEY && echo && export OPENAI_API_KEY
read -rs -p "Anthropic key: " ANTHROPIC_API_KEY && echo && export ANTHROPIC_API_KEY
```

## Step 2: Define your tiers

The LiteLLM Router takes a `model_list`. Each entry has a `model_name`, which is the alias your code calls, and `litellm_params`, which holds the real provider and model. I name the aliases after the job, not the vendor. That way swapping a model later is a one-line change and the rest of the code never notices.

Create `router.py`:

```python
import re
from litellm import Router, completion_cost

MODEL_LIST = [
    {"model_name": "cheap", "litellm_params": {"model": "openai/gpt-5-nano"}},
    {"model_name": "strong", "litellm_params": {"model": "openai/gpt-5"}},
    {"model_name": "backup", "litellm_params": {"model": "anthropic/claude-sonnet-4-5"}},
]

router = Router(
    model_list=MODEL_LIST,
    num_retries=2,
    fallbacks=[{"cheap": ["strong"]}, {"strong": ["backup"]}],
)
```

The model names here are ones LiteLLM has pricing data for in 1.112.1. Use whatever your account has access to. The `fallbacks` list says: if the cheap tier fails after its retries, try the strong tier, and if the strong tier fails, try the backup provider. A cheap request that falls through costs more, but it still gets answered.

## Step 3: Write the routing rule

This is the part people overthink. You do not need a classifier model on day one. A few honest rules catch most of the difference, and they cost nothing to run.

Add this to `router.py`:

```python
HARD_WORDS = re.compile(
    r"\b(prove|refactor|architect|design|debug|trade-?offs?|step by step|why)\b",
    re.IGNORECASE,
)
CODE_FENCE = re.compile(r"```|~~~")


def pick_tier(messages: list[dict]) -> str:
    texts = []
    for m in messages:
        content = m.get("content")
        if isinstance(content, str):
            texts.append(content)
        elif isinstance(content, list):
            for part in content:
                if part.get("type") == "text":
                    texts.append(part.get("text", ""))
                else:
                    return "strong"
    text = " ".join(texts)
    if len(text) > 4000:
        return "strong"
    if CODE_FENCE.search(text):
        return "strong"
    if HARD_WORDS.search(text):
        return "strong"
    return "cheap"
```

Four signals: long inputs, anything with a code block fenced by backticks or tildes, wording that usually means reasoning rather than recall, and any non-text part such as an image. Content can be a plain string or a list of parts, so the function reads the text parts from both shapes. I send anything with an image to the strong tier because a small model may not accept images at all.

Treat the word list as a starting point. Pull a week of real prompts from your logs, run them through `pick_tier`, and read the ones that land on each side. You will find your own words quickly.

## Step 4: Call through the router and log the cost

Now put every provider call behind one function that logs the tier and cost, and build `ask` on top of it:

```python
def call(tier: str, messages: list[dict], **kwargs):
    response = router.completion(model=tier, messages=messages, **kwargs)
    try:
        usd = completion_cost(completion_response=response)
        cost = f"${usd:.6f}" if usd > 0 else "unknown (no price data)"
    except Exception as exc:
        cost = f"unknown ({type(exc).__name__})"
    print(f"tier={tier} model={response.model} cost={cost}")
    return response


def ask(messages: list[dict], **kwargs):
    return call(pick_tier(messages), messages, **kwargs)
```

`completion_cost` returns the cost in US dollars as a float, based on LiteLLM's pricing table. For a model with no pricing data it either raises or, in my testing through the Router in 1.112.1, returns `0.0`. I handle both and log the cost as unknown rather than zero, because an unpriced call reported as free is worse than no number at all. If you run a model that really is free, such as one on your own hardware, expect it to show as unknown. Logging both the tier you chose and the model that actually answered matters. When a fallback fires, those two disagree, and that is exactly the event you want to see.

In a real service, send that line to your normal logs instead of printing it.

## Step 5: Escalate when the cheap answer is not good enough

Rules decide before the call. Sometimes you only know after. A simple pattern is to let the cheap model try first for tasks with a checkable output, and escalate if the check fails. JSON is the easiest case:

```python
import json


def parse_object(response) -> dict | None:
    try:
        data = json.loads(response.choices[0].message.content or "")
    except json.JSONDecodeError:
        return None
    return data if isinstance(data, dict) else None


def ask_json(messages: list[dict]) -> dict:
    data = parse_object(call("cheap", messages))
    if data is None:
        data = parse_object(call("strong", messages))
    if data is None:
        raise ValueError("no tier returned a JSON object")
    return data
```

Both attempts go through `call`, so the discarded cheap answer still shows up in your cost log. The check also rejects valid JSON that is not an object, such as a bare list or `null`, because callers expecting a dict would break on it. Only use this pattern where you can verify the result in code. Asking the cheap model whether its own answer is good is not a check.

## Check it works

You can test the routing and the fallbacks without a real API call. LiteLLM accepts a `mock_response` argument, and the Router also accepts `mock_response` inside a deployment's `litellm_params`, including an exception to simulate an outage.

First, the routing rule and a mocked call. Create `check.py`:

```python
from router import ask, pick_tier

cases = [
    "What is the capital of Japan?",
    "Help me debug this:\n```python\nprint(1/0)\n```",
    "Explain the trade-offs between Postgres and SQLite for a CLI tool.",
]
for c in cases:
    print(pick_tier([{"role": "user", "content": c}]), "|", c.splitlines()[0])

r = ask([{"role": "user", "content": cases[0]}], mock_response="Tokyo.")
print(r.choices[0].message.content)
```

```bash
python check.py
```

You should see `cheap` for the first case, `strong` for the other two, then a `tier=cheap` log line and `Tokyo.`.

Then prove the fallback chain with a separate file, `test_fallback.py`, where the cheap deployment always fails:

```python
from litellm import Router

router = Router(
    model_list=[
        {"model_name": "cheap", "litellm_params": {
            "model": "openai/gpt-5-nano",
            "mock_response": Exception("cheap model is down")}},
        {"model_name": "strong", "litellm_params": {
            "model": "openai/gpt-5",
            "mock_response": "answered by the strong tier"}},
    ],
    fallbacks=[{"cheap": ["strong"]}],
)

r = router.completion(model="cheap", messages=[{"role": "user", "content": "hi"}])
print(r.model, "|", r.choices[0].message.content)
```

```bash
python test_fallback.py
```

The last line should read `gpt-5 | answered by the strong tier`. LiteLLM also logs an error for the failed cheap call, which is expected. When I ran this, neither file made a network request for the mocked calls.

## When it goes wrong

**Everything goes to the strong tier.** Your rules are too eager. Common culprits are a long system prompt that pushes every request past the length limit, or a word like "why" that appears in casual questions. Measure the length of the user turn only, or tune the word list against real logs.

**The log says `cost=unknown`.** The model is probably missing from LiteLLM's pricing table, so `completion_cost` raised or returned zero. Check the exact model string, or upgrade LiteLLM, since new models are added to the table over time.

**A fallback never happens.** Make sure the key in `fallbacks` matches a `model_name` alias exactly, not the provider model string. `{"cheap": ["strong"]}` works. `{"openai/gpt-5-nano": ["strong"]}` does not.

**Authentication errors on the backup provider.** Each provider needs its own key in the environment. The router will happily fall through to a provider you never configured and fail there, so test each tier at least once with a real key before relying on it.

**Requests hang for a long time.** Retries and fallbacks multiply latency. With `num_retries=2` and two fallback hops, a bad outage can mean several slow attempts. Set a per-deployment `timeout` in `litellm_params` for anything user-facing. Also note that the log line covers the response your code received. Retries and fallback hops inside the router are not logged one by one, so treat the log as one line per answer, not one line per attempt.

## Closing note

The router itself is the easy part. The value comes from the log line: once you can see which tier answered each request and what it cost, you can move work down a tier with evidence instead of hope. When the rules stop being enough, the next step is to replace `pick_tier` with a small classifier trained on those same logs, keeping the router and fallbacks exactly as they are.
