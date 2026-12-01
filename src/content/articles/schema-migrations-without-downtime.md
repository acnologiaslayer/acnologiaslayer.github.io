---
slug: schema-migrations-without-downtime
title: Schema Migrations Without Downtime
description: The expand and contract approach I use to change database schemas safely while old and new versions of a service run side by side.
date: 2026-09-08
tags: Databases, Backend, DevOps
---

The scariest deploy in most systems is not new code. It is a schema change. Code can be rolled back in a minute. A dropped column cannot.

Zero downtime migrations are less about clever tooling and more about one rule: at every moment during a rollout, the database must work for both the old version of the code and the new one.

## Why the naive approach breaks

The naive migration renames a column and deploys code that uses the new name, all at once. In practice there is always a window where some instances run the old code and some run the new. Rolling deploys guarantee it. During that window, one of them is reading a column that does not exist.

The same applies to rollbacks. If the new code fails and you roll back, the old code must still work against the migrated schema.

## Expand, migrate, contract

The pattern I use for almost every non-trivial change has three phases.

**Expand.** Add the new structure without removing anything. A new column, a new table, a new index. Make it nullable or give it a default so existing writes still succeed.

**Migrate.** Deploy code that writes to both the old and new structures, then backfill existing rows in batches. Once the backfill is complete and verified, switch reads to the new structure.

**Contract.** After the new code has been stable for a while, and you are confident you will not roll back, stop writing the old structure and finally remove it.

A column rename becomes several small deploys instead of one risky one. That feels slower, but each step is reversible, and that is the point.

## Backfills deserve care

Backfilling millions of rows in a single transaction will lock tables, bloat logs and possibly stall replicas. I run backfills in small batches, keyed by primary key ranges, with a short pause between batches. The job should be resumable, so a failure halfway through does not mean starting again.

Watch replication lag during the backfill. If replicas fall behind, read traffic sent to them starts returning stale data, which creates subtle bugs that look unrelated.

## Know what locks your database takes

Different databases and versions behave differently. Adding a nullable column is usually cheap. Adding a column with a volatile default, changing a column type or adding a foreign key can rewrite the table or take a strong lock. Creating an index without the concurrent option can block writes.

Before running a migration in production, I want to know which lock it takes and for how long. Running it against a production-sized copy is the most reliable way to find out. Setting a lock timeout on the migration session is a good safety net, so a migration that cannot get its lock fails quickly instead of queueing every other query behind it.

## Keep migrations separate from deploys

I prefer running schema migrations as their own step, not automatically at application startup. Startup migrations run once per instance, race with each other, and couple your schema change to a code deploy. A separate, explicit migration step makes the order of operations visible and lets you pause between phases.

## Constraints and validation

Adding a NOT NULL constraint or a foreign key to a large existing table is a classic outage. Many databases let you add the constraint without validating existing rows first, then validate later in a less disruptive way. Use that two-step approach whenever it is available.

## Closing thought

A safe migration is boring by design. If a schema change feels exciting, split it into more steps.
