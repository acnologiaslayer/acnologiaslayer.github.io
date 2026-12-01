---
slug: the-outbox-pattern-for-reliable-events
title: The Outbox Pattern for Reliable Events
description: Why writing to a database and publishing an event in the same request goes wrong, and how the transactional outbox keeps state and events consistent.
date: 2026-11-03
tags: Distributed Systems, Backend, Databases
---

A very common piece of backend code looks like this: save the order to the database, then publish an `OrderPlaced` event to a message broker. It works in testing. It works most of the time in production. And occasionally it leaves the system in a state where the order exists but no event was ever sent, or the event was sent for an order that does not exist.

The outbox pattern is the standard fix, and it is simpler than it sounds.

## The dual write problem

The issue is that the database and the broker are two separate systems, and there is no shared transaction between them.

If you commit to the database and then the publish fails, because the broker is down or the process crashes, the event is lost. Downstream services never learn about the order.

If you publish first and then the database commit fails, consumers react to an order that was never saved.

Retrying helps a little but does not close the gap. A crash at the wrong moment still loses the event. Distributed transactions across database and broker exist in theory, but they are rarely supported well and add significant complexity.

## How the outbox works

The idea is to stop writing to two systems in the request path. Instead:

1. In the same database transaction that changes business state, insert a row into an `outbox` table describing the event.
2. Commit. The state change and the event record now succeed or fail together.
3. A separate relay process reads new rows from the outbox and publishes them to the broker.
4. Once the broker confirms, the relay marks the row as sent or deletes it.

Because the outbox row lives in the same transaction as the business change, it is impossible to have one without the other.

## Two ways to relay

**Polling.** The relay periodically queries the outbox for unsent rows, publishes them in order and marks them sent. It is easy to build and understand. The trade-off is a small delay and some extra load on the database.

**Change data capture.** A tool reads the database's transaction log and streams new outbox rows to the broker. This has lower latency and no polling load, but adds infrastructure to run and monitor.

I usually start with polling. It is enough for most systems and has few moving parts. CDC is worth it when volume is high or latency matters.

## Consumers must still be idempotent

The relay can crash after publishing but before marking a row as sent. When it restarts, it will publish that event again. So the outbox gives at least once delivery, not exactly once.

That is fine, as long as consumers handle duplicates. Including a unique event ID in every message and having consumers record processed IDs, or designing handlers so repeating them has no extra effect, closes the loop.

## Ordering and housekeeping

If order matters for a given entity, publish outbox rows in insertion order per entity, and use the entity ID as the partition key on the broker.

The outbox table also needs cleaning. Deleting or archiving sent rows on a schedule keeps it small and fast. An index on the unsent status column keeps the relay query cheap.

## Watch the relay

The relay is now a critical component. Monitor the age of the oldest unsent row. If it grows, events are piling up and downstream services are falling behind reality. That metric is one of the most useful alerts in an event-driven system.

## Closing thought

The outbox replaces a hope that two writes both succeed with a guarantee that one write did.
