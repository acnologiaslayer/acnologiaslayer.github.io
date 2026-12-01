---
slug: evaluating-llm-output-past-it-seems-good
title: Evaluating LLM Output Past "It Seems Good"
description: How I build evaluation sets, choose metrics and use model graders carefully, so LLM features can change without guessing whether they got worse.
date: 2026-09-25
tags: AI, LLM, Engineering
---

The most common evaluation method for LLM features is someone trying a few prompts and saying "it seems good". That works for a demo. It does not work once real users arrive, because the inputs they send are stranger than anything you tried, and every change you make afterwards is a gamble.

Evaluation is the part of LLM engineering that turns opinions into decisions. It is also the part teams most often postpone.

## Build the dataset first

An evaluation set is a collection of inputs with a definition of what a good output looks like. I start small, often thirty to fifty cases, and grow it over time. The cases should come from three places:

- Typical requests that represent most of the traffic.
- Edge cases you know are hard, such as ambiguous questions or missing data.
- Real failures from production, added every time someone reports one.

That last source is the most valuable. A failure that becomes a test case can never silently return.

## Decide what good means

"Good" needs to be broken down into things you can check. For a support assistant it might be: answers the question, uses only the provided documents, cites the right source, does not promise refunds, stays under a certain length.

Some of these are objective and can be checked with code. Others are judgement calls. Separating the two matters, because they need different tools.

## Use code wherever you can

Deterministic checks are cheap and trustworthy. Does the output parse as valid JSON? Are required fields present? Does every citation refer to a document that was actually retrieved? Is a forbidden phrase present? For extraction and classification tasks, exact match or field-level accuracy against labelled answers is often all you need.

I write these checks before reaching for anything fancier.

## Model graders, used carefully

For qualities like relevance, faithfulness or tone, using a model to grade outputs is practical and scales well. It also has known weaknesses. Graders can prefer longer answers, prefer their own style, and drift when the grading prompt changes.

A few habits help. Give the grader a clear rubric with specific criteria rather than "rate from 1 to 10". Ask for a short reason before the score. Prefer pairwise comparisons, "is A or B better for this criterion", over absolute scores. And periodically check the grader against human judgement on a sample, so you know how far to trust it.

## Look at the outputs

Metrics hide things. A score can stay flat while the type of mistake changes completely. I always keep a habit of reading a sample of outputs by hand, especially after a change. Ten minutes of reading often reveals a pattern no metric was built to catch.

## Run evaluations on every change

Evaluation is only useful if it runs when things change: a prompt edit, a new model version, a different chunking strategy, a retrieval tweak. I like wiring the evaluation set into CI so a pull request shows the before and after scores. It does not need to block merges at first. Visibility alone changes behaviour.

## Production is part of evaluation

Offline sets never cover everything. In production I track signals such as user feedback, retries, escalation to humans, and whether a user had to rephrase. Sampling real conversations for review, with appropriate privacy controls, feeds new cases back into the dataset.

## Closing thought

You cannot improve what you only feel. Write down what good looks like, and the system will start to show you where it falls short.
