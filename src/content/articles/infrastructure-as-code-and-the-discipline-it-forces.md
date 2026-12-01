---
slug: infrastructure-as-code-and-the-discipline-it-forces
title: Infrastructure as Code and the Discipline It Forces
description: Why infrastructure as code matters less for automation than for the habits it builds, from code review and drift detection to sensible module design.
date: 2026-10-02
tags: DevOps, Cloud, Engineering
---

Infrastructure as code is usually sold as automation. Write a file, run a command, get a database. That part is useful, but it is not the main benefit.

The real value is the discipline. Once infrastructure lives in code, it gets the same treatment as everything else the team builds: review, history, testing and ownership. Most of the problems I see come from teams that adopted the tool but skipped the habits.

## Every change goes through review

The first habit is simple and often broken. No one changes infrastructure by hand in the console. Every change is a pull request with a plan output attached, so the reviewer can see exactly what will be created, modified or destroyed.

That plan output is the most valuable artefact in the whole workflow. A reviewer who sees "1 to destroy" on a production database will stop and ask questions. A console click gives nobody that chance.

## Drift is a symptom

Drift happens when reality no longer matches the code, usually because someone fixed something by hand during an incident. Some drift is inevitable. Ignoring it is not.

I like a scheduled job that runs a plan against each environment and reports differences. When drift appears, the fix is either to bring the change into code or to revert it. Leaving it means the next apply may silently undo an emergency fix, at the worst possible moment.

## State needs care

Tools such as Terraform keep a state file that maps code to real resources. That file is sensitive and central. It belongs in remote storage with locking, encryption and versioning, never on a laptop. Access to it should be as restricted as access to production itself, because it often contains secrets and resource identifiers.

Splitting state into smaller units, per environment and per system, reduces blast radius. A mistake in one stack should not be able to touch everything.

## Modules are an API

Reusable modules are where teams either save a lot of time or create a lot of pain. A good module is like a good library: a small, clear interface, sensible defaults, and versioned releases. A bad module exposes every possible option, hides surprising behaviour, and changes under its users.

I prefer modules that encode the organisation's standards, such as encryption on, logging on, tags required, and keep the knobs few. Pin module versions in each consumer so upgrades are deliberate.

## Environments should differ in values, not structure

If staging and production are built from different code, staging stops being a useful test. I aim for the same modules in every environment, with differences limited to inputs such as sizes, counts and domain names. That way a change that works in staging has a good chance of behaving the same in production.

## Secrets do not belong in the code

Infrastructure code often needs secrets, such as database passwords or API keys. Those should come from a secrets manager at apply time or be generated and stored there, not written into variables files in the repository. Treat anything committed as public, even in a private repo.

## Test what you can

Full infrastructure testing is hard, but some checks are cheap. Formatting and validation in CI. Policy checks that reject public buckets or open security groups. Running plans for every environment on every pull request. These catch a surprising share of mistakes before anyone applies anything.

## Closing thought

The tool writes the infrastructure. The discipline is what keeps it trustworthy a year later.
