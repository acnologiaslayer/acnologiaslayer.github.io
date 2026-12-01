---
slug: timeouts-retries-and-circuit-breakers
title: Timeouts, Retries and Circuit Breakers
description: A practical guide to designing for failure in distributed systems, and how the three basic resilience patterns interact when you combine them.
date: 2026-09-04
tags: Distributed Systems, Backend, Architecture
---

Every network call will eventually fail. Sometimes it fails fast with an error, which is the easy case. More often it fails slowly, hanging until something upstream runs out of threads or connections. The slow failures are the ones that cascade.

Timeouts, retries and circuit breakers are the basic tools for containing that. Each is simple on its own. The trouble starts when they are combined without thinking about how they interact.

## Timeouts come first

If a call has no timeout, you have accepted that a dependency can hold your resources forever. Many HTTP clients and database drivers default to very long or infinite timeouts, so the first thing I check in any service is what the real values are.

A useful timeout is based on the dependency's normal latency, not a round number. If a service answers in 50 milliseconds at the 99th percentile, a 30 second timeout protects nothing. I usually start a little above the observed p99 and adjust.

Timeouts also need to fit inside the caller's own budget. If your API promises a response within two seconds and it calls three services in sequence, each with a two second timeout, the maths does not work. I like passing a deadline through the request so each hop knows how much time is left.

## Retries help only with transient failures

A retry is a bet that the next attempt will succeed. That bet is good for a dropped connection or a brief overload. It is bad for a validation error, a missing record or a dependency that is down hard.

So retries need rules:

- Retry only on errors that are likely transient, such as timeouts, connection resets or explicit "try again" responses.
- Only retry operations that are safe to repeat. That means reads, or writes protected by an idempotency key.
- Use exponential backoff with jitter, so a thousand clients do not retry in lockstep.
- Cap the attempts. Two or three is usually enough.

## Retries multiply

This is the part that catches teams out. If service A retries three times, and each call goes to B, which also retries three times against C, a single user request can become nine calls to C. Add another layer and it becomes twenty-seven. During a partial outage that amplification is often what turns a slowdown into a full outage.

My rule of thumb is to retry at one layer only, ideally closest to the user or at the edge of the failing dependency, not at every hop. A retry budget, where retries are limited to a percentage of normal traffic, is another good guard.

## Circuit breakers stop the bleeding

A circuit breaker watches the failure rate of calls to a dependency. When failures cross a threshold, it opens and fails calls immediately for a while, instead of letting them pile up. After a cool-down it lets a few test calls through, and closes again if they succeed.

The value is twofold. Your service stops wasting threads on a dependency that cannot answer, and the dependency gets breathing room to recover instead of being hammered by retries.

The design question is what to do while the breaker is open. Sometimes the answer is a clear error. Often it is a fallback: a cached value, a default, or a degraded feature. "Recommendations unavailable" is a far better experience than a page that never loads.

## Bulkheads keep failures local

Related to breakers is isolating resources per dependency. If one slow dependency can use up the whole connection pool, it takes down calls to healthy dependencies too. Separate pools or concurrency limits per downstream keep a failure in one corner of the system.

## Test the failure, not just the code

These patterns are easy to configure wrongly and hard to verify by reading code. I like injecting latency and errors in a staging environment, or in production carefully, to watch what actually happens. Does the breaker open? Does the fallback work? Do the retries amplify?

## Closing thought

Resilience is not about preventing failure. It is about deciding, in advance, how small a failure is allowed to stay.
