---
slug: architecture-decision-records-people-actually-read
title: Architecture Decision Records People Actually Read
description: How I write architecture decision records that stay useful: a small format, honest alternatives, records kept next to the code and never rewritten.
date: 2026-12-22
tags: Architecture, Leadership, Engineering
---

Every codebase is full of decisions nobody remembers making. Why this service owns the customer table. Why we chose a queue over direct calls. Why the obvious library was rejected. The people who knew have moved teams, and the reasoning left with them.

Architecture decision records exist to fix that. In my experience, most teams that try them end up with a folder of stale documents nobody opens. The format is not the problem. The habits around it are.

## What an ADR is for

An ADR captures one decision, the context it was made in, and the consequences the team accepted. That is all. It is not a design document, a specification or a meeting summary.

The value shows up months later, when someone asks "can we change this?" A good record answers two questions quickly. What problem were we solving, and what did we knowingly give up? If the context has changed, the engineer asking now has a clear basis for revisiting the choice instead of guessing whether there was a hidden reason.

Without that record, teams tend to fall into one of two traps. They either preserve a decision forever out of fear, or they reverse it casually and rediscover the original problem the hard way.

## Keep the format small

I use a short template and resist adding sections to it:

- **Title.** A short statement of the decision, such as "Use PostgreSQL row-level security for tenant isolation".
- **Status.** Proposed, accepted, superseded or deprecated.
- **Context.** The forces at play. Constraints, deadlines, team skills, load expectations.
- **Decision.** What we chose, stated plainly.
- **Alternatives considered.** Each with one or two lines on why it lost.
- **Consequences.** What gets easier, what gets harder, and what we will have to watch.

Most good ADRs fit on one screen. When a record runs to several pages, it is usually two decisions glued together, or a design document wearing the wrong label. Split it, or link out to the longer material.

The alternatives section is the one I care about most. A decision without its rejected options reads like an announcement. With them, it reads like reasoning, and that is what a future reader needs.

## Write them at the right moment

The best time to write an ADR is before the decision is final. A proposed record, opened as a pull request, becomes the place where the discussion happens. Reviewers comment on the context and challenge the alternatives in writing, and the final version reflects what the team actually agreed.

Writing them afterwards works too, but the quality drops. People remember the decision and forget the doubts. The consequences section turns into a list of benefits, and the honest tradeoffs disappear.

I also keep a low bar for what deserves one. If a choice is expensive to reverse, affects more than one team, or is likely to be questioned by the next person who joins, it gets a record. Picking a date library usually does not. Picking how services authenticate to each other always does.

## Store them next to the code

ADRs belong in the repository they describe, in a plain folder such as `docs/decisions`, numbered in order. They are reviewed like code, versioned like code and found by searching the codebase.

I have seen teams keep them in a wiki instead. It works for a while, then the wiki gets reorganised, permissions drift, and the records become hard to find from the code they explain. When the decision sits in the same repository, a short comment in the relevant module can point to it, and the link stays valid.

For decisions that span many repositories, a central architecture repository is fine, as long as each affected repository links to it.

## Never edit history

An accepted ADR is immutable. When a decision changes, write a new record that supersedes the old one, and update only the status line of the original to point forward.

This feels bureaucratic at first. It pays off because the history itself is information. Seeing that we moved from a shared database to separate schemas, and later to separate databases, tells a new engineer how the system grew and which pressures pushed it. Rewriting the original record erases that story.

## Make them part of the workflow

Records only stay alive if people meet them during normal work. A few habits help:

- Link the relevant ADR in pull requests that touch the area it governs.
- Mention ADRs in code review when someone proposes a change that conflicts with one. The answer is not "no", it is "write a superseding record".
- Walk new engineers through the five or six most important records during onboarding.
- Review proposed records in the regular architecture or design sync, rather than in a separate process.

The goal is that writing an ADR feels like a normal part of making a significant change, not an extra approval step.

## Where they go wrong

The failure modes are predictable. Records written to justify a decision already made, with alternatives invented after the fact. Records so vague they could describe any system. Records that nobody updates when the decision is superseded, so the folder quietly contradicts the code.

The last one is the most damaging, because a wrong record is worse than a missing one. When I find a stale record, I fix its status immediately, even if writing the replacement has to wait.

## Closing thought

An ADR is a note to an engineer you will never meet, explaining why things are the way they are. Write it for that person, keep it short, and let it be honest about what you gave up.
