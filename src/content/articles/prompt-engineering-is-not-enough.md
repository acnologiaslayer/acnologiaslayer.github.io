---
slug: prompt-engineering-is-not-enough
title: Prompt Engineering Is Not Enough
description: Why reliable LLM features come from system structure, with retrieval, tools, validation and fallbacks, rather than from ever longer prompts.
date: 2026-09-22
tags: AI, LLM, Architecture
---

Every LLM project goes through a phase where the prompt grows. A rule is added for each failure. Then examples. Then capital letters. After a few weeks the prompt is two pages long, nobody dares touch it, and the model still gets things wrong in new ways.

Prompts matter. But when a feature needs to be reliable, the answer is usually structure around the model, not more words inside the prompt.

## Treat the model as one component

I find it useful to draw an LLM feature the same way I would draw any service. There is input, preparation, a call to a component that is powerful but unpredictable, then validation and output. Once it is drawn that way, the familiar engineering questions come back. What happens when this component returns garbage? How do I know it is degrading? What is the fallback?

The model is not the system. It is a dependency with an unusual failure mode.

## Narrow the task

Large, open instructions invite large, open failures. A prompt that says "read this contract and tell me everything important" will be inconsistent. Splitting the job into smaller steps, such as extracting parties, then dates, then obligations, each with a tight schema, gives the model less room to wander and gives you checkpoints to validate.

Smaller steps also let you use cheaper models for simple parts and reserve the expensive model for the part that really needs reasoning.

## Give it facts instead of asking it to remember

If the answer depends on your data, retrieve that data and put it in the context. Asking a model to recall product details, policies or prices from training is asking for confident invention. Retrieval does not remove hallucination, but it changes the question from "what do you know" to "what does this text say", which models handle far better.

The same idea applies to calculations and lookups. If a tool can compute the answer exactly, let the model call the tool rather than doing arithmetic in its head.

## Constrain the output

Free text is hard to check. Structured output, using JSON schemas or the structured output features many providers now offer, turns a vague response into something your code can validate. Required fields, allowed values and types can all be enforced.

When validation fails, you have options: retry with the error message, fall back to a simpler path, or ask a human. Each of those is better than passing unchecked text to a user.

## Validate in code

Some checks belong outside the model entirely. Does every cited source actually exist in the retrieved set? Is the extracted date a valid date? Does the response mention a competitor or a price it should not? Plain code is cheap, deterministic and testable. I use it for every rule that can be expressed as a rule.

## Keep a set of test cases

The biggest structural improvement is usually an evaluation set: real inputs with expected outcomes. Without it, every prompt change is a guess, and fixing one case often breaks three others silently. With it, you can change prompts, models or retrieval and see the effect.

## Plan for the model changing

Providers update and retire models. A prompt tuned carefully for one version can behave differently on the next. Pinning model versions, keeping evaluations runnable, and isolating model calls behind a small interface make those upgrades routine instead of stressful.

## Closing thought

A good prompt makes a model better. A good system makes it safe to depend on.
