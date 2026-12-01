---
slug: designing-tools-for-llm-agents
title: Designing Tools for LLM Agents
description: How I design the tools an LLM agent can call, with narrow scopes, clear descriptions, safe defaults and human approval for actions that matter.
date: 2026-11-17
tags: AI, LLM, Architecture
---

When an LLM agent misbehaves, people usually look at the prompt or the model. More often the problem is the tools it was given. A tool that is too broad, badly described or unsafe by default will be misused, not out of malice, but because the model is doing its best with an unclear interface.

Designing tools for agents is API design with an unusual client. That client reads every word of the documentation, takes it literally, and sometimes guesses.

## One tool, one clear job

Broad tools invite broad mistakes. A single `run_sql` tool gives an agent enormous power and very little guidance. Several narrow tools, such as `get_customer_orders`, `get_order_status` and `list_recent_refunds`, each with typed parameters, are easier for the model to choose correctly and far easier to secure.

I aim for tools that map to actions a careful human operator would recognise. If I cannot describe what a tool does in one sentence, it is probably doing too much.

## Descriptions are the interface

The model decides which tool to use, and how, mostly from its name, description and parameter schema. Vague descriptions produce vague behaviour. A good description says what the tool does, when to use it, when not to use it, and what the result looks like.

Parameter descriptions matter just as much. "Date in YYYY-MM-DD format, in the customer's local time zone" prevents a whole class of errors that "date" alone invites.

## Return useful, compact results

Tool results go back into the model's context. Returning an entire database record or a large API payload wastes tokens and can bury the important detail. I return only the fields the agent needs, in a consistent structure, with clear status information.

Errors deserve the same care. A message such as "No order found with ID 4821. Check the ID or search by customer email instead" helps the agent recover. A raw stack trace does not.

## Separate reading from acting

Tools that read data are relatively low risk. Tools that change things, such as issuing refunds, sending messages, deleting records or deploying code, are where real damage happens. I keep these clearly separated, and I treat write tools with extra layers of protection:

- Strict validation of parameters in code, not just in the schema.
- Limits on amounts, counts and scope.
- Idempotency keys, so a repeated call does not repeat the action.
- Human approval for anything irreversible or high impact.

The agent can propose an action. A person, or a deterministic policy check, confirms it.

## Enforce permissions outside the model

The model should never be the security boundary. Each tool should run with the permissions of the user the agent is acting for, and authorisation should be checked in the tool's own code. If a user cannot see an order through the normal application, the agent should not be able to see it either.

Treat any text the agent reads from documents, emails or web pages as untrusted. Instructions hidden in that text should not be able to trigger powerful tools without the same checks.

## Log every call

Every tool call, its parameters, its result and the reasoning step that led to it should be recorded. These logs are essential for debugging, for evaluation and for answering the question "why did the agent do that?" after the fact.

## Fewer tools often work better

It is tempting to give an agent dozens of tools. Past a certain point, tool selection gets worse and costs go up. Grouping tools by task, and only exposing the ones relevant to the current workflow, keeps the agent focused.

## Closing thought

An agent is only as safe as the most powerful tool you hand it. Design that tool as if it will be called at the worst possible moment.
