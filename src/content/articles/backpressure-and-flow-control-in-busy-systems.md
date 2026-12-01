---
slug: backpressure-and-flow-control-in-busy-systems
title: Backpressure and Flow Control in Busy Systems
description: What backpressure is, why unbounded queues hide overload until it is too late, and the techniques I use to keep high-throughput systems stable.
date: 2026-10-23
tags: Distributed Systems, Backend, Architecture
---

Every system has a maximum rate it can handle. When work arrives faster than that, it has to go somewhere. In many systems it goes into a queue, a buffer or memory, quietly, until something runs out and the whole thing falls over.

Backpressure is the idea that a system under load should push back on its producers instead of silently absorbing more work than it can finish.

## Unbounded queues hide problems

An unbounded queue feels safe. Nothing is rejected, nothing is lost. In reality it converts an overload into latency, then into memory pressure, then into a crash. By the time the crash happens, the queue may hold minutes or hours of work that is no longer useful, such as requests whose callers gave up long ago.

The first rule I apply is that every queue and buffer has a limit. What happens when the limit is reached is a design decision, and it should be made on purpose.

## Three responses to overload

When a component is full, it can do one of three things.

**Block the producer.** The producer waits until there is space. This is natural in streaming pipelines and in-process channels, and it propagates pressure upstream automatically.

**Reject the work.** The component returns an error, such as an HTTP 429 or 503, and the caller decides what to do. This is common at service boundaries.

**Drop or shed work.** Some work is simply discarded, ideally the least valuable. Telemetry, non-critical updates and stale requests are good candidates.

Which one is right depends on the work. Payments should never be silently dropped. Metrics samples often can be.

## Bound concurrency, not just rate

Rate limits cap how many requests arrive per second. Concurrency limits cap how many are in progress at once. The second is often more useful, because the cost of a request varies. A service that allows fifty concurrent requests will stay healthy even when some requests are slow, while a fixed rate limit might let in more work than it can finish.

Adaptive concurrency limits, which adjust based on observed latency, take this further and work well for services with changing performance.

## Propagate deadlines

If a caller will give up after two seconds, there is no point processing its request after three. Passing deadlines through the system lets each component skip work that is already too late. This alone can make recovery after a spike much faster, since the system stops spending effort on abandoned requests.

## Streaming systems need flow control

In message pipelines, consumers that cannot keep up should not keep pulling messages into memory. Pull-based consumption with a bounded prefetch, explicit acknowledgements and consumer lag monitoring keep things stable. Reactive streaming libraries build demand signalling into the protocol so producers only send what consumers ask for.

When consumer lag grows steadily, that is the system telling you capacity is short. Scale consumers, slow producers, or accept that some work will be delayed, but do not ignore it.

## Prioritise when shedding

Not all traffic is equal. Health checks, logged-in users completing a purchase and internal batch jobs have different value. Tagging work with a priority and shedding the lowest first keeps the most important paths alive during an overload.

## Test the overload

Load tests that stop at expected peak traffic miss the interesting part. I like pushing a system well past its limits in a test environment to see how it fails. A good system slows down and rejects cleanly, then recovers when load drops. A bad one falls over and stays down.

## Closing thought

A system that can say "not now" survives far more than one that always says "yes".
