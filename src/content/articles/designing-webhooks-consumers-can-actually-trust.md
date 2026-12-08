---
slug: designing-webhooks-consumers-can-actually-trust
title: Designing Webhooks Consumers Can Actually Trust
description: How I design webhook delivery that survives failures: async workers, retries with backoff, duplicates, ordering, HMAC signatures and replay.
date: 2026-12-08
tags: APIs, Distributed Systems, Backend
---

Webhooks look like the easiest integration you can offer. You send an HTTP POST when something happens, and the other side reacts. Then a customer misses an event, receives one twice, or gets a forged request, and you learn how much was hiding behind that simple POST.

I have built webhook systems on both ends, sending and receiving. The sending side carries most of the responsibility, so most of this is written from there.

## Treat delivery as a product, not a side effect

The most common mistake I see is firing the webhook inline, inside the request that changed the data. If the consumer is slow, your API is slow. If the consumer is down, the event is lost, or worse, your own transaction fails because someone else's server returned a 500.

I always separate the two. The business change writes an event record in the same transaction as the data, and a separate delivery worker picks it up and sends it. This gives you a durable record of what should have been sent, independent of whether the consumer was reachable at that moment.

Once delivery has its own pipeline, it can have its own retries, rate limits and monitoring. That is where it belongs.

## Retry with backoff, and know when to stop

Consumers fail. They deploy, they hit rate limits, they have outages. A single attempt is not a delivery guarantee.

My default is exponential backoff with jitter, spread over roughly a day, with a fixed maximum number of attempts. Any 2xx response counts as success. Timeouts, connection errors and 5xx responses are retried. Most 4xx responses are worth retrying a few times too, because a misconfigured endpoint is often fixed within hours.

Keep the request timeout short. Five to ten seconds is plenty. A consumer that needs longer than that to respond is doing its work inline, and you should not hold your workers hostage to it.

When attempts run out, do not silently discard the event. Mark it as failed, keep it, and make it visible. If an endpoint fails consistently for days, disable it and notify the owner. Retrying into a dead endpoint forever wastes capacity and hides the problem.

## Assume duplicates and say so

With retries, duplicates are unavoidable. Your worker can send an event, the consumer can process it, and the response can be lost on the way back. From your side that looks like a failure, so you send it again.

You cannot fix this on the sending side, so be honest about it. Document that delivery is at least once. Include a stable, unique event ID in every payload and in a header, and tell consumers to record the IDs they have processed. This one field saves more support tickets than anything else in the design.

## Do not promise ordering you cannot keep

Retries and parallel workers break ordering. An "order.updated" event can arrive before the "order.created" it depends on, simply because the first attempt at the earlier event timed out.

Strict ordering per resource is possible, but it is expensive. One failing event blocks every event behind it for that resource. In most cases I prefer to give consumers what they need to cope instead. Each payload carries a timestamp and, where it matters, a version number for the resource, so a consumer can ignore anything older than what it has already seen.

## Thin events or full payloads

There are two broad styles. A full payload contains the current state of the resource. A thin event contains only the type and the ID, and the consumer calls your API to fetch the latest state.

Full payloads are convenient, but they can be stale by the time they arrive, especially after retries. They also push sensitive data to a URL you do not control. Thin events add an API call, but the consumer always reads fresh data through your normal authorisation checks.

For anything with permissions or personal data, I lean towards thin events. For simple notifications where staleness is harmless, a full payload is fine. Whichever you choose, version the payload format so you can change it later without breaking existing consumers.

## Sign every request

A webhook endpoint is a public URL. Anyone who finds it can post to it. Consumers need a way to know a request really came from you.

The standard approach is an HMAC signature over the raw request body using a secret shared per endpoint, sent in a header. Include a timestamp in the signed content and tell consumers to reject requests older than a few minutes, which stops replays of captured requests. Support two active secrets per endpoint so consumers can rotate without downtime.

Publish a small verification example in the languages your customers use. I have seen consumers skip verification entirely because the documentation only described the algorithm in prose. A copyable snippet removes that excuse.

## Give consumers a way to recover

Even a well-built system will leave consumers with gaps. Their database was restored from backup, or a bug in their handler dropped events for an afternoon.

Two features help here. A delivery log, visible to the consumer, showing each attempt, the status code and the response time. And a way to replay events, either individually or for a time range. Ideally there is also a list API, so a consumer can reconcile against your source of truth rather than relying on webhooks alone.

With these in place, most problems become self-service. Without them, every gap turns into a support ticket and a manual script.

## Advice for the receiving side

If you are consuming webhooks, the rules mirror the ones above. Verify the signature before doing anything else. Respond with a 2xx quickly and push the real work onto a queue. Deduplicate by event ID. Treat the payload as a hint and fetch the current state when correctness matters. And reconcile periodically, because a webhook you never received leaves no error behind.

## Closing thought

A webhook is a promise that you will tell someone when something changes. The POST is the easy part. Everything else is about keeping that promise when the network, the consumer and your own system all misbehave at once.
