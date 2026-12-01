---
slug: building-an-internal-platform-teams-actually-use
title: Building an Internal Platform Teams Actually Use
description: Lessons on treating an internal developer platform as a product, with paved roads, real users and adoption earned rather than mandated.
date: 2026-09-11
tags: DevOps, Leadership, Engineering
---

Internal platforms fail in a predictable way. A capable team spends months building something impressive, announces it, and then watches product teams keep using their own scripts. The platform was technically good. It just did not solve the problem people had that week.

I have come to think of an internal platform as a product whose customers happen to sit in the same company. That framing changes most of the decisions.

## Start with the most painful path

The best first feature is rarely the most interesting one. It is usually the thing every team does, does badly, and complains about. Setting up a new service. Getting a database provisioned. Shipping to production with proper secrets and monitoring.

I like to sit with two or three teams and watch them do one of these tasks end to end. Where they wait, where they copy and paste from an old repo, where they ask someone on chat for help. That list is the roadmap.

## Build a paved road, not a wall

A paved road is the easiest way to do something correctly. A new service template that already has CI, health checks, structured logging, tracing and a deployment pipeline. A database module that comes with backups and sensible defaults.

The key word is easiest. If the paved road is slower than the workaround, people take the workaround. I would rather offer a well-supported default and allow teams to step off it with a reason, than mandate a path that does not fit everyone and create quiet resentment.

## Self-service beats tickets

If using the platform means filing a ticket and waiting for the platform team, you have built a queue, not a platform. The goal is that a team can get what it needs without talking to anyone, using a CLI, a portal or a pull request against a config repo.

That does not mean no guardrails. Policies can be encoded: allowed instance sizes, required tags, network rules. The platform says yes automatically when the request is within policy, and only escalates the unusual cases to a human.

## Documentation is part of the product

A platform with poor documentation is a platform that generates support requests. I want a short getting started guide that works on the first try, reference docs that are generated where possible, and examples taken from real services.

A useful test is to give the docs to an engineer who has never used the platform and watch them. Every question they ask is a missing sentence.

## Measure adoption and friction

You cannot tell whether a platform is working by how much it does. Measure who uses it and how long common tasks take. Time to first deploy for a new service is a good headline number. Number of services on the paved road versus off it is another.

Also collect friction directly. A short feedback channel and regular conversations with the heaviest users will tell you more than any dashboard.

## Keep the team close to users

Platform teams drift away from product reality. A rotation where platform engineers pair with product teams, or help during their incidents, keeps the empathy fresh. It also surfaces needs that would never appear in a feature request.

## Do not migrate everyone at once

Forcing all existing services onto a new platform in one push is risky and politically expensive. I prefer starting with new services, then migrating existing ones when they have a natural reason to change. Once the paved road is clearly better, migrations start to request themselves.

## Closing thought

Nobody adopts a platform because it is elegant. They adopt it because Tuesday got easier.
