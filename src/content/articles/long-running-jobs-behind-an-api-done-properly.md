---
slug: long-running-jobs-behind-an-api-done-properly
title: Long-Running Jobs Behind an API, Done Properly
description: How I design APIs for work that takes minutes: 202 Accepted, a durable job record, polite polling, idempotent starts and honest failure handling.
date: 2026-12-15
tags: APIs, Backend, Architecture
---

Some work does not fit inside an HTTP request. Generating a large report, importing a spreadsheet with a hundred thousand rows, transcoding a video or running a multi-step LLM pipeline can take minutes. Teams often start by raising the timeout and hoping. That works until a load balancer, a proxy or a mobile network decides the connection has been open long enough.

The better answer is to stop pretending the work is synchronous. I reach for the asynchronous request-reply pattern, and the details matter more than the idea.

## Accept the work, then return immediately

The shape is simple. The client sends a request to start the job. The server validates it, records a job, and responds right away with `202 Accepted`, a job identifier and a URL where the client can check progress.

```http
POST /reports
202 Accepted
Location: /jobs/7f3a9c
```

The important part is what happens before that response. I validate everything I can up front: permissions, input shape, file size, whether the referenced records exist. If the request is going to fail for a reason I could have known in the first hundred milliseconds, the client should hear about it immediately as a normal `400`, `403` or `413` for an oversized upload, not as a failed job five minutes later.

## The job record is the contract

Once a job exists, the job record becomes the thing both sides rely on. I keep it in a durable store, usually the main database, with a small and stable set of fields.

- An identifier that is safe to expose, plus the owning account or tenant.
- A status from a short list: `queued`, `running`, `succeeded`, `failed`, `cancelled`.
- Timestamps for creation, start and finish.
- Optional progress, such as rows processed out of a total.
- A result reference on success, and a structured error on failure.

I resist adding statuses over time. Every new state is something every client has to handle. If a step inside the job needs more detail, that belongs in a progress message, not a new top-level status.

The work itself goes onto a queue or a job runner, but the queue is not the source of truth. Queues lose context, retry in surprising ways and are hard to query. The job record is what the status endpoint reads.

I write the job record and an outbox entry in the same transaction, then dispatch from the outbox until the work is published. Otherwise a crash between saving and enqueueing leaves a job that says `queued` forever.

## Polling is fine, done politely

Polling has a bad reputation it does not fully deserve. A status endpoint that reads one row by primary key is cheap, easy to cache for a second or two and works through every proxy and firewall. For most jobs, it is the right default.

To keep polling polite, I return a `Retry-After` header that tells the client how long to wait before asking again. The server knows more about expected duration than the client does, so it should set the pace.

When the job finishes, the status response points to the result. For a report, that might be a short-lived download URL. For a data import, it might be a summary of what was created and what was rejected.

Every status and result lookup checks that the caller owns the job. An unguessable ID is not authorisation.

## Push when it earns its place

Webhooks, server-sent events or WebSockets can replace polling, and sometimes they should. If a user is watching a progress bar in a browser, a stream of updates feels much better than a spinner that refreshes every few seconds.

I still keep the status endpoint even when push exists. Push channels drop messages, disconnect and arrive out of order. A client that misses the completion event needs a reliable way to find out what happened. Push is the fast path, the status endpoint is the truth.

## Make starting a job idempotent

Clients retry. Networks fail after the server has accepted the request but before the client has read the response. Without care, that produces two identical jobs, two charges for compute and two copies of the same report.

I accept an idempotency key on the start request. If the same key arrives again from the same account within a reasonable window, the server returns the existing job instead of creating a new one. A unique constraint on account and key makes this atomic, so two concurrent retries cannot both win. I also store a hash of the request inputs with the key, and reject a reused key whose inputs differ. It removes a whole class of support tickets.

## Plan for failure and cancellation

Long-running work fails in more ways than short requests do. Workers get restarted during deploys. External services time out halfway through. A user realises they uploaded the wrong file.

A few habits help here:

- Workers hold a lease on the job and renew it with a heartbeat. A sweeper requeues jobs whose lease has expired, and each new lease carries a fencing token, so a stalled worker that wakes up cannot write to the job any more.
- Attempts are counted, with backoff between them. After a set limit the job moves to `failed` with a clear error instead of crashing workers forever.
- Steps are safe to repeat, and completed steps are checkpointed on the job record. Repeat-safe steps make replay harmless, and checkpoints are what let a restarted job resume rather than start over.
- Errors are stored in a shape the client can act on. "Row 4,210 has an invalid date" is useful. A stack trace is not.
- Cancellation is a request, not a guarantee. The API sets a flag, and the worker checks it between steps. The status moves to `cancelled` only once the worker has actually stopped.

## Clean up what you create

Job records and results accumulate quietly. I set a retention period for both from the start, and I tell clients what it is. A result URL that silently stops working after a week is a bug report waiting to happen. A documented expiry is a design decision.

## Closing thought

A long-running job is a promise the server makes to come back with an answer. The pattern is mostly about keeping that promise honest: say clearly what was accepted, say clearly where things stand, and never leave the client guessing.
