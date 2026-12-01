---
slug: feature-flags-are-an-architecture-tool
title: Feature Flags Are an Architecture Tool
description: Why I treat feature flags as part of the system design, with types, owners and expiry dates, instead of a scattered set of if statements.
date: 2026-09-01
tags: Architecture, Engineering, DevOps
---

Feature flags usually arrive as a convenience. Someone wants to merge unfinished work, so they wrap it in an `if`. A year later the codebase has two hundred flags, nobody knows which ones are safe to remove, and a single misconfigured toggle can take down checkout.

Flags are powerful because they separate deploying code from releasing behaviour. That separation is an architectural decision, and it deserves the same care as any other part of the design.

## Not all flags are the same kind of thing

The first step is naming what kind of flag you are adding, because each kind has a different lifespan and risk.

- **Release flags** hide unfinished work. They should live for days or weeks, then be deleted.
- **Experiment flags** split traffic to measure an outcome. They end when the experiment ends.
- **Operational flags** are kill switches and degradation controls, such as turning off recommendations when the recommender is struggling. These can live for years.
- **Permission flags** gate features by plan or customer. These are really product configuration and often belong in your entitlement model, not your flag tool.

When a team mixes these up, short-lived flags become permanent and permanent ones get deleted by accident. I ask for the type to be recorded when the flag is created.

## Every flag needs an owner and an end date

A flag without an owner is technical debt with a switch on it. I like a simple rule: release and experiment flags get an expiry date at creation. When the date passes, the flag shows up in a report and the owner either removes it or explains why not.

Some teams automate this with a lint rule or a CI check that fails when an expired flag is still referenced. That sounds strict, but it is much cheaper than discovering a dead code path during an incident.

## Evaluate flags at the edges

Where a flag is checked matters. If the same flag is evaluated deep inside ten functions, you get inconsistent behaviour within a single request and code that is hard to reason about.

I prefer evaluating flags once, as close to the entry point as possible, and passing the decision down as a normal parameter or by selecting a different implementation. A flag that chooses between two strategy classes is far easier to test and remove than one that leaks into every branch.

## Plan for the flag system failing

Your flag service is now a dependency of every request that checks a flag. If it is slow or unavailable, what happens?

Good SDKs cache flag state locally and fall back to defaults. You still need to choose those defaults on purpose. For a release flag the safe default is usually "off". For a kill switch the safe default is usually "feature on", since the switch only exists for emergencies. Write that decision down next to the flag.

## Test both paths, then delete one

While a flag exists, both paths are production code. That means both need tests. It also means your test matrix grows with every flag, which is another reason to keep their number small.

The cleanup is the part teams skip. Removing a flag should be a planned task in the same epic that added it, not a someday item. When the rollout is complete, delete the flag, delete the old path and delete the tests for it.

## Flags and data changes

Flags work well for code paths and badly for irreversible data changes. If turning a flag on writes data in a new format, turning it off again may not restore the old state. For those cases I pair flags with expand and contract migrations, so both versions of the code can read the data while the rollout happens.

## Closing thought

A flag is a promise that the code will be simpler later. Keep the promise, or do not make it.
