---
slug: cell-based-architecture-to-contain-the-blast-radius
title: Cell-Based Architecture to Contain the Blast Radius
description: How I use cell-based architecture to limit the blast radius of failures: a thin router, a careful partition key, and deploys that go one cell at a time.
date: 2026-12-29
tags: Architecture, Distributed Systems, Cloud
---

Most outages I have helped clean up were not caused by the whole system failing at once. One bad deploy, one noisy tenant or one poisoned config value hit a shared component, and because everything depended on that component, everyone went down together.

Redundancy does not fix this. What helps is limiting how much of the system any single failure can reach. Cell-based architecture is the most direct way I know to do that.

## What a cell is

A cell is a complete, independent copy of your service stack that serves a fixed slice of your customers. Each cell has its own application instances, its own databases, its own queues and its own caches. Cells do not call each other, and they do not share stateful infrastructure.

If you have ten cells and one of them fails, roughly a tenth of your customers notice. The other nine cells keep working, because nothing they depend on was touched.

Zones protect you from a data centre problem. Cells protect you from your own mistakes, which in my experience are far more common.

## The router is the only shared part

Something has to decide which cell a request belongs to. That is the cell router, and it is the one component every request passes through.

Because it is shared, I keep it as thin as possible. It looks up a partition key, usually a tenant or account ID, finds the assigned cell in a mapping table, and forwards the request. It does no business logic, holds no session state and calls no downstream services. The mapping table is small and read-heavy, so each router holds a full copy in memory and refreshes it on a schedule, rather than caching keys one at a time. That way routing keeps working for every existing tenant, not only recently seen ones, if the mapping store is briefly unavailable.

Every feature added to the router is a feature that can take down all cells at once, so I resist making it smarter.

## Choosing the partition key

The partition key decides everything else, so it deserves real thought. A good key has three properties.

- **Most requests carry it.** If half your endpoints cannot tell you the tenant, you cannot route them.
- **Data rarely crosses it.** If customers in different cells constantly need each other's data, you will end up building cross-cell calls, and the isolation is gone.
- **It spreads load reasonably.** One giant customer in a cell with many small ones is a known problem. Plan for large tenants to get a dedicated cell.

For most B2B SaaS products, the tenant ID is the natural choice. For consumer products it is harder, and sometimes a user ID or a geographic region works better.

## Deploy one cell at a time

The biggest practical win from cells is how they change deployments. Instead of rolling a release across the whole fleet, you deploy to one cell, watch it, then move to the next.

I usually keep one small cell as the first stop, populated with internal accounts and a few customers who have agreed to receive changes early. A bad release hurts that cell and stops there. The pipeline halts automatically when the cell's error rate or latency moves past its baseline, and the remaining cells never see the change. Error rates alone miss releases that return wrong answers successfully, so I also run synthetic checks that verify real outcomes, and I make sure the first cell carries enough varied traffic to be a meaningful test.

This applies to configuration as well as code. Many of the worst incidents I have seen came from a config push that went everywhere in seconds. If config changes also roll cell by cell, a bad value becomes a contained incident instead of a global one.

## What you give up

Cells are not free, and I would not recommend them to every team.

**Operational overhead goes up.** You are running many copies of the stack. Provisioning, monitoring and patching all have to be automated, because doing them by hand across many cells does not scale. If your infrastructure is not already defined as code, fix that first.

**Global features get harder.** Anything that needs a view across all customers, such as billing reports, admin search or analytics, cannot query one database anymore. I stream it into a separate analytical store and accept slight lag.

**Moving customers is a real project.** Rebalancing a tenant means copying its data, catching up on writes made during the copy, then flipping the mapping. The details are where data gets lost. Replayed changes must be applied in commit order and be idempotent, so a retried step cannot apply a write twice. Before the flip, writes to the source cell must be fenced, so a router with a stale mapping cannot land writes there after the destination takes over. Any write freeze should be a lease that expires, with migration state stored durably, so a crashed move can resume or roll back instead of leaving the tenant stuck. This needs to be a tested, routine tool, not a one-off script someone writes during an incident.

**Capacity is less efficient.** Each cell needs headroom of its own, so total spare capacity is higher than in one shared pool.

## When cells make sense

I reach for cells when a few conditions hold together. The product is multi-tenant with a clear partition key. An outage affecting every customer at once would be seriously damaging. The team already has solid automation for infrastructure and deployments. And the system is large enough that its failures have started to come from scale and change rather than simple bugs.

For an early product with a handful of customers, a well-structured modular monolith with good deployment practices is the better choice. Cells add cost long before they pay it back.

You also do not need to start with many cells. Two cells, with the router and mapping table in place, already give you most of the architectural discipline. Adding the third and fourth is then an operational task rather than a redesign.

## Closing thought

Every system will eventually ship a bad change. The question is how many customers it reaches before you notice. Cells turn that from "all of them" into "a few of them", and that difference is worth designing for once you have something worth protecting.
