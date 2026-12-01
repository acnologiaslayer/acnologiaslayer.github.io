---
slug: sagas-keeping-data-consistent-across-services
title: "Sagas: Keeping Data Consistent Across Services"
description: How sagas coordinate multi-step business processes across services without distributed transactions, and how to design compensations that work.
date: 2026-11-06
tags: Distributed Systems, Architecture, Backend
---

In a monolith with one database, a business process like "place order, reserve stock, charge card" can run inside a single transaction. If any step fails, everything rolls back. Once those steps live in different services with different databases, that safety net is gone.

Sagas are the usual answer. They replace one big transaction with a sequence of local transactions, each with a way to undo it if a later step fails.

## The basic idea

A saga breaks a process into steps. Each step is a local transaction in one service. If every step succeeds, the process is complete. If a step fails, the saga runs compensating actions for the steps that already succeeded, in reverse order.

For an order, that might be: create the order as pending, reserve stock, charge payment, confirm the order. If payment fails, release the stock and mark the order as cancelled.

The system is never fully consistent in the middle. It is consistent at the end, one way or the other.

## Compensation is not rollback

This is the part teams underestimate. A compensating action is a new business operation, not an undo button. You cannot un-send an email or un-ship a parcel. You can send a correction or arrange a return.

So for each step, I ask: what is the business meaning of reversing this? Sometimes it is straightforward, such as releasing reserved stock. Sometimes it is a refund, which has its own rules and delays. Sometimes there is no reversal and the step needs to move later in the sequence, after the risky steps have succeeded.

Ordering steps so that the hardest to reverse happen last is one of the most useful design choices in a saga.

## Choreography or orchestration

**Choreography** means each service reacts to events from the previous one. The order service emits `OrderCreated`, inventory reacts and emits `StockReserved`, payment reacts, and so on. There is no central coordinator.

This works for short, simple flows. As the flow grows, it becomes hard to see the whole process, and the logic is spread across services.

**Orchestration** means a coordinator, often a small state machine, tells each service what to do and handles the responses. The whole process is visible in one place, which makes it easier to understand, change and monitor.

For anything beyond three or four steps, or anything involving money, I prefer orchestration. Workflow engines such as Temporal or cloud step function services can provide durable state, retries and timeouts out of the box, though a well-built state machine in a database works too.

## Every step must be idempotent

Messages get retried. Coordinators restart. A step may run more than once, and so may a compensation. Each one needs to be safe to repeat, usually through an idempotency key tied to the saga instance and step.

## Handle the in-between states

While a saga is running, data is in an intermediate state. An order is "pending payment" rather than placed or cancelled. The rest of the system and the user interface need to understand these states. Showing an honest "processing" status is better than pretending the operation is complete.

## Timeouts and stuck sagas

Steps can hang. A payment provider may never respond. Each step needs a timeout and a decision on what happens when it expires: retry, compensate, or escalate to a human. Monitoring for sagas stuck in one state too long catches problems that no error log will show.

## Closing thought

A saga trades the comfort of a single transaction for the honesty of a process that knows how to recover.
