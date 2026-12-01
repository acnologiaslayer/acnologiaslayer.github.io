---
slug: canary-releases-and-progressive-delivery
title: Canary Releases and Progressive Delivery
description: How canary releases limit the blast radius of a bad deploy, what to measure during a rollout, and how to make automatic rollback trustworthy.
date: 2026-11-20
tags: DevOps, Cloud, Engineering
---

Every deploy is an experiment. You believe the new version is better, but production will tell you whether you were right. The question is how many users have to find out with you.

Progressive delivery is the practice of releasing a change to a small slice of traffic first, watching what happens, and expanding only when the evidence is good. Canary releases are the most common form.

## How a canary works

A small number of instances, or a small share of traffic, runs the new version alongside the old one. Perhaps one percent at first. If error rates, latency and key business signals look healthy, the share grows, to ten percent, then fifty, then all of it. If something looks wrong, traffic shifts back and the canary is removed.

The point is to make the blast radius of a bad release small and the decision to continue based on data rather than hope.

## Decide what healthy means before you deploy

A canary is only as good as the signals used to judge it. I define them up front for each service:

- Error rate, compared between canary and baseline.
- Latency percentiles, especially p95 and p99.
- Saturation signals such as CPU, memory and connection pool usage.
- One or two business signals, such as checkout completion or successful logins.

Comparing canary against the current version at the same moment matters. Comparing against last week's numbers mixes in traffic patterns and noise.

## Give it enough traffic and time

A canary that receives ten requests tells you very little. The slice needs enough traffic for the metrics to mean something, and enough time to cover behaviour that only appears after a while, such as memory leaks, cache expiry or scheduled jobs.

For low-traffic services, a longer canary period or synthetic traffic can help. For high-traffic services, even one percent may be plenty.

## Automate the decision, carefully

Tools such as Argo Rollouts, Flagger and managed deployment services can promote or roll back automatically based on metrics. This works well once the signals are reliable. When they are noisy, automation either rolls back good releases or promotes bad ones, and people stop trusting it.

I usually start with automated analysis that recommends a decision and a human who confirms it. Once the thresholds have proven themselves, the human step can go.

## Rollback must be boring

Progressive delivery assumes you can go back quickly. That depends on the rest of the system. Database migrations need to be backwards compatible, so the old version still works against the new schema. Feature flags help separate risky behaviour changes from code deploys. Configuration changes should be versioned and reversible too.

If rolling back is frightening, people delay it, and a small problem becomes a large one.

## Watch for things canaries miss

Some problems do not show up in a traffic slice. A bug that corrupts data in a shared database affects everyone regardless of which version wrote it. Changes to background workers or message consumers may need their own rollout strategy. Clients that cache responses can carry a problem beyond the canary window.

For these, I add extra safeguards such as data validation checks, staged rollouts for consumers, and feature flags for behaviour that touches shared state.

## Closing thought

A canary does not make releases safe. It makes them small enough to be wrong without anyone getting hurt.
