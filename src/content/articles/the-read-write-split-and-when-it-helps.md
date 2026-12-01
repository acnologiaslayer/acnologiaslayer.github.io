---
slug: the-read-write-split-and-when-it-helps
title: The Read-Write Split and When It Helps
description: When routing reads to database replicas actually helps, what replication lag does to correctness, and the patterns I use to keep users from seeing stale data.
date: 2026-10-09
tags: Databases, Backend, Distributed Systems
---

Adding read replicas is one of the first scaling moves teams make with a relational database. Writes go to the primary, reads go to replicas, and the primary gets breathing room. It often works well.

It also introduces a new kind of bug, one that only appears under load and is hard to reproduce: users who cannot see the change they just made.

## When the split helps

A read-write split makes sense when the workload is read heavy and the primary is struggling because of read volume. Dashboards, product listings, search results, reports and APIs that mostly fetch data are good candidates.

It does not help with write bottlenecks. If the primary is slow because of heavy writes, lock contention or a few expensive transactions, replicas will not fix that. They also replay every write, so they need similar capacity.

Before adding replicas, I check whether the problem can be solved more cheaply. Missing indexes, inefficient queries and a lack of caching are more common causes of database pressure than raw read volume.

## Replication lag is the price

Most replicas are asynchronous. A write commits on the primary, then gets shipped to replicas a moment later. Usually that moment is milliseconds. Under load, during large transactions or when a replica is short on resources, it can stretch to seconds or more.

During that window, a replica returns old data. If a user updates their profile and the next page reads from a lagging replica, they see the old profile and assume the save failed. Some will click save again.

## Patterns for read-your-own-writes

There are a few practical ways to deal with this.

**Route by freshness need.** Reads that must reflect the latest state, such as the page right after a user edits something, go to the primary. Reads that tolerate a few seconds of delay, such as listings and analytics, go to replicas. This needs the application to make the distinction explicitly, which is a good thing.

**Stick to the primary after a write.** After a user writes, route their reads to the primary for a short window. A flag in the session or a timestamp in a cookie is enough.

**Track replication position.** Some databases let you record the log position of a write and wait until a replica has caught up to it before reading. This is precise but more complex.

I usually start with the first two. They are simple and cover most cases.

## Make the routing visible

Silent routing inside a database driver or proxy is convenient and dangerous. Developers forget which connection a query uses, and a new feature quietly reads stale data. I prefer the choice to be explicit in code, for example separate repository methods or a clear parameter, so it shows up in review.

## Monitor lag and fail safely

Replication lag should be a first-class metric with alerts. When a replica falls too far behind, the router should stop sending it traffic and fall back to other replicas or the primary. A replica that is minutes behind is worse than no replica, because it returns wrong answers with confidence.

## Think about failover

Replicas are also part of your failover plan. If the primary dies and a replica is promoted, any writes not yet replicated may be lost. Know what your setup guarantees and test the failover, rather than discovering the answer during an outage.

## Closing thought

A read replica gives you capacity in exchange for time. Decide which reads can afford to spend it.
