---
slug: the-modular-monolith-as-a-starting-point
title: The Modular Monolith as a Starting Point
description: Why a well-structured monolith with clear module boundaries is often the best first architecture, and how it keeps the path to services open.
date: 2026-11-13
tags: Architecture, Backend, Engineering
---

The debate between monoliths and microservices is usually framed as a choice between a big ball of mud and a fleet of tidy services. That is a false choice. There is a third option that I recommend more often than either: a single deployable application with strong internal boundaries.

A modular monolith gives you most of the design benefits of services without most of their operational cost.

## What makes it modular

A modular monolith is split into modules that map to business capabilities, such as billing, catalogue, orders or identity. Each module owns its data and exposes a small public interface. Other modules use that interface and nothing else.

The important part is the enforcement. Without it, the boundaries erode within months. I like a few concrete rules:

- Modules communicate through public interfaces or internal events, never by reaching into each other's internals.
- Each module owns its tables. Other modules do not query them directly.
- Dependencies between modules are declared and checked, using build tooling, architecture tests or lint rules that fail when a forbidden import appears.

## Why start here

Early in a product's life, the domain is still being discovered. Boundaries you draw on day one will be wrong in places. In a monolith, moving a boundary is a refactor. Across services, it is a migration involving APIs, data copies and coordinated deploys.

A single deployable also means one pipeline, one place to look for logs, local transactions where they make sense, and simple debugging. A small team spends its time on the product instead of on infrastructure.

## Boundaries are the real work

The difficult part of microservices was never the network. It was finding good boundaries. A modular monolith forces you to do that work while the cost of getting it wrong is still low.

I look for boundaries around business capabilities with their own language and rules, where changes tend to happen together. If two modules always change in the same pull request, they are probably one module. If a module needs data from five others to do anything, its boundary may be in the wrong place.

## Keep data separate even in one database

Sharing one database is fine. Sharing tables across modules is where monoliths become tangled. Separate schemas per module, or at least a clear naming convention with enforced ownership, keeps each module's data private. Cross-module queries go through interfaces or read models built for that purpose.

This discipline is what makes it possible to extract a module into a service later without untangling years of joins.

## When to extract a service

Some modules eventually earn their independence. Good reasons include very different scaling needs, a separate team that needs to deploy on its own schedule, different reliability or compliance requirements, or a different technology fit, such as a machine learning workload.

When that happens, a well-bounded module already has a defined interface and its own data. Extraction becomes a matter of putting a network call behind an existing contract.

## Watch for warning signs

A modular monolith can still go wrong. Long build times, a test suite that takes an hour, frequent merge conflicts between teams, or modules that bypass interfaces "just this once" are signals to act. Some can be fixed with tooling and discipline. Others suggest it is time to split.

## Closing thought

Services are a deployment decision. Modularity is a design decision. Make the design decision first.
