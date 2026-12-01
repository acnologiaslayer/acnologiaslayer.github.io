---
slug: event-driven-architecture-without-the-chaos
title: Event-Driven Architecture Without the Chaos
description: How to get the decoupling benefits of events while keeping flows traceable, schemas stable and ownership clear as the number of consumers grows.
date: 2026-10-13
tags: Architecture, Distributed Systems, Backend
---

Event-driven architecture starts out feeling liberating. A service publishes "order placed", and any number of other services react without the publisher knowing about them. Teams move independently. Coupling drops.

Then, a year later, nobody can explain what happens when an order is placed. Twelve consumers react, some publish their own events, and a bug in one shows up three hops away. The decoupling was real, but so was the loss of visibility.

## Events are facts, not commands

The most useful rule I know is to publish events as facts about something that already happened, in past tense. `OrderPlaced`, `PaymentFailed`, `ShipmentDispatched`. The publisher is stating what is true, not telling anyone what to do.

When an event is really a disguised command, such as `SendWelcomeEmail`, the coupling comes back. The publisher now depends on a specific consumer doing a specific thing. If you need a command, send a command to a known recipient, and be honest about the dependency.

## Decide what goes in the payload

There are two broad styles. Thin events carry an identifier and little else, and consumers call back to fetch details. Fat events carry the relevant state, so consumers can act without calling back.

Thin events keep payloads small but create a burst of calls to the publisher and a risk of reading newer state than the event described. Fat events reduce that, but make the schema a bigger contract. I lean towards carrying the data that describes the change itself, and avoiding the temptation to include the entire aggregate.

## Schemas are contracts

An event schema is an API with unknown clients. Treat it with the same care. Use a schema format with clear evolution rules, such as Avro, Protobuf or JSON Schema, keep schemas in a registry or shared repository, and check compatibility in CI. Additive changes are fine. Removing or renaming fields needs a new event version and a migration period.

## Expect duplicates and disorder

Most brokers deliver at least once, so consumers will see some events twice. Partitioning usually preserves order only within a key. Consumers need to be idempotent, typically by tracking processed event IDs or by making the operation naturally repeatable, and they should not assume global ordering.

If order matters for a given entity, partition by that entity's ID so its events stay in sequence.

## Publish reliably

A common bug is updating the database and then publishing an event, where the publish fails after the commit. Now the system's state and its event stream disagree. The outbox pattern fixes this by writing the event to a table in the same transaction as the state change, then relaying it to the broker separately.

## Make flows visible

To keep the chaos down, the system needs a map. I like a simple catalogue listing each event, its owner, its schema, and its known consumers. Some teams generate this from code or broker metadata. Distributed tracing that propagates context through message headers lets you follow one business flow across services.

## Watch the consumers

Consumer lag is the key operational metric. A consumer falling behind means the system is quietly getting more out of date. Dead letter queues catch messages that cannot be processed, and someone should own looking at them, otherwise they become a graveyard.

## Not everything should be an event

Request and response is still the right model when the caller needs an answer now, such as checking stock before confirming an order. Events are best for reactions that can happen a little later. Mixing the two thoughtfully is better than forcing everything into one style.

## Closing thought

Events let services forget about each other. Someone still has to remember how the whole thing fits together.
