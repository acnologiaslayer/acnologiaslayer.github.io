---
slug: observability-without-drowning-in-data
title: Observability Without Drowning in Data
description: How I decide what to log, measure and trace so a team can answer real production questions without paying to store noise forever.
date: 2026-08-04
tags: DevOps, Engineering, Distributed Systems
---

Most teams I meet do not have an observability problem. They have a volume problem. They log everything, keep it for months, pay a large bill for it, and still cannot answer the one question that matters during an incident: what changed, and who is affected?

Observability is not about collecting more. It is about being able to ask a new question of a running system without shipping new code. That goal shapes every decision below.

## Start from the questions, not the tools

Before I pick a stack, I write down the questions the on-call engineer will need to answer at 3am. Is the service up? Are users getting errors? Is it slow, and for whom? Which dependency is the cause? What deployed in the last hour?

Each question maps to a signal. Availability and error rate are metrics. "Slow for whom" needs traces or high-cardinality events. "What deployed" is a change event that should sit on the same dashboard. If a signal does not answer one of these questions, I treat it as optional until proven useful.

## Metrics are for alerting, not for debugging

Metrics are cheap, aggregated, and fast to query. That makes them ideal for alerts and for the first glance at a dashboard. I keep a small set per service, usually built around request rate, error rate and latency percentiles, plus saturation for the resources that actually run out, such as connection pools, queue depth or memory.

The mistake I see most is putting user IDs or request IDs into metric labels. Cardinality explodes, the metrics backend slows down, and the bill follows. Labels should be things with a bounded set of values: endpoint, status class, region, version.

Alert on symptoms users feel, not on causes. "Error rate above 2 percent for 5 minutes" is a good page. "CPU at 80 percent" usually is not, because high CPU with healthy latency is just a busy machine doing its job.

## Logs should be structured or they are just text

Unstructured logs are fine on a laptop and painful in production. I push teams to log JSON with consistent field names: timestamp, level, service, trace ID, and a short event name. The event name matters more than people think. `payment_authorised` is searchable. "Payment was successfully authorised for the user" with interpolated values is not.

Then I set levels honestly. Debug logs stay off in production by default and can be switched on per service when needed. Info logs record business events and state changes, not every function call. If a log line would fire thousands of times per second and nobody has ever read it, it goes.

Retention is a decision, not a default. Hot, searchable storage for a week or two covers most incidents. Anything needed longer for audit goes to cheap object storage.

## Traces connect the dots

Once a system has more than a handful of services, traces are what turn "the API is slow" into "the API is slow because the pricing service is waiting on a cold cache". A trace ID carried through every hop, and written into every log line, lets you jump from an alert to a trace to the exact logs for that request.

I rarely keep every trace. Head sampling at a low rate plus tail sampling that always keeps errors and slow requests gives you the interesting traces at a fraction of the cost. OpenTelemetry has made the instrumentation side much less of a lock-in decision, which I appreciate.

## Put change on the same screen

A surprising share of incidents start with a deploy, a config change or a feature flag flip. If those events are not visible next to the error graph, people waste the first twenty minutes guessing. I annotate dashboards with deploys and flag changes, and I make sure every service reports its version as a label.

## Make it someone's job, a little

Observability decays. Dashboards go stale, alerts get noisy, and people start ignoring pages. I like a short monthly review: which alerts fired, which were useful, which were noise, and which incidents had no alert at all. Delete the noisy ones without guilt.

## Closing thought

The goal is not to see everything. It is to see the right thing quickly, and to know what you chose not to keep.
