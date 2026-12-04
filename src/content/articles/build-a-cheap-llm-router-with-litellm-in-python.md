---
slug: build-a-cheap-llm-router-with-litellm-in-python
title: Build a Cheap LLM Router With LiteLLM in Python
description: Route easy prompts to a cheap model and hard ones to a strong model with the LiteLLM Router, plus fallbacks, cost logging and offline tests.
date: 2026-12-04
tags: Guide, AI, LLM
---

Most LLM traffic I see in real products is boring. Someone asks for a summary, a label, a rewrite, a one-line answer. Sending all of that to the most capable model you can afford is like routing every HTTP request through your slowest, most expensive service because a few of them need it.

By the end of this guide you will have a small Python router that looks at each request, sends easy ones to a cheap model and hard ones to a strong model, falls back automatically when a provider fails, and logs what every call cost. It is about 50 lines, built on the LiteLLM Router, and you can test all of it offline without spending a cent.

I wrote and ran this against LiteLLM 1.112.1 on Python 3.13. LiteLLM moves fast, so check the version you install.

## What you need

- Python 3.9 or newer (I used 3.13).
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

Export your keys in the shell rather than writing them into code. LiteLLM reads the standard variable names for each provider.

```bash
export OPENAI_API_KEY="your-openai-key"
export ANTHROPIC_API_KEY="your-anthropic-key"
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


def pick_tier(messages: list[dict]) -> str:
    text = " ".join(
        m["content"] for m in messages if isinstance(m.get("content"), str)
    )
    if len(text) > 4000:
        return "strong"
    if "```" in text:
        return "strong"
    if HARD_WORDS.search(text):
        return "strong"
    return "cheap"
```

Three signals: long inputs, anything with a code block, and wording that usually means reasoning rather than recall. The `isinstance` check skips messages whose content is a list of parts, such as images, so the function does not crash on them.

Treat the word list as a starting point. Pull a week of real prompts from your logs, run them through `pick_tier`, and read the ones that land on each side. You will find your own words quickly.

## Step 4: Call through the router and log the cost

Now wrap the call so every request picks a tier, goes through the router and reports its cost:

```python
def ask(messages: list[dict], **kwargs):
    tier = pick_tier(messages)
    response = router.completion(model=tier, messages=messages, **kwargs)
    try:
        cost = completion_cost(completion_response=response)
    except Exception:
        cost = 0.0
    print(f"tier={tier} model={response.model} cost=${cost:.6f}")
    return response
```

`completion_cost` returns the cost in US dollars as a float, based on LiteLLM's pricing table. It raises if a model has no pricing data, which is why I catch it rather than let a logging line break a user request. Logging both the tier you chose and the model that actually answered matters. When a fallback fires, those two disagree, and that is exactly the event you want to see.

In a real service, send that line to your normal logs instead of printing it.

## Step 5: Escalate when the cheap answer is not good enough

Rules decide before the call. Sometimes you only know after. A simple pattern is to let the cheap model try first for tasks with a checkable output, and escalate if the check fails. JSON is the easiest case:

```python
import json


def ask_json(messages: list[dict]) -> dict:
    response = router.completion(model="cheap", messages=messages)
    text = response.choices[0].message.content or ""
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        response = router.completion(model="strong", messages=messages)
        return json.loads(response.choices[0].message.content or "")
```

Only use this where you can verify the result in code. Asking the cheap model whether its own answer is good is not a check.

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

**`completion_cost` keeps returning 0.0.** The model is probably missing from LiteLLM's pricing table, so the call raised and the `except` caught it. Check the exact model string, or upgrade LiteLLM, since new models are added to the table over time.

**A fallback never happens.** Make sure the key in `fallbacks` matches a `model_name` alias exactly, not the provider model string. `{"cheap": ["strong"]}` works. `{"openai/gpt-5-nano": ["strong"]}` does not.

**Authentication errors on the backup provider.** Each provider needs its own key in the environment. The router will happily fall through to a provider you never configured and fail there, so test each tier at least once with a real key before relying on it.

**Requests hang for a long time.** Retries and fallbacks multiply latency. With `num_retries=2` and two fallback hops, a bad outage can mean several slow attempts. Set a per-deployment `timeout` in `litellm_params` for anything user-facing.

## Closing note

The router itself is the easy part. The value comes from the log line: once you can see which tier answered each request and what it cost, you can move work down a tier with evidence instead of hope. When the rules stop being enough, the next step is to replace `pick_tier` with a small classifier trained on those same logs, keeping the router and fallbacks exactly as they are.
