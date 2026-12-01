---
slug: technical-debt-as-a-deliberate-decision
title: Technical Debt as a Deliberate Decision
description: How I treat technical debt as a choice with a known cost, record it when it is taken on, and make the case for paying it down in business terms.
date: 2026-10-16
tags: Engineering, Leadership, Architecture
---

"Technical debt" has become a label for any code someone does not like. That makes it hard to talk about seriously. If everything is debt, nothing can be prioritised, and the conversation with product managers turns into engineers asking for time and not being able to say what they will get for it.

I find the term useful only when it describes a decision: we chose a faster path now, knowing it would cost us later.

## Good debt and bad debt

Taking on debt on purpose is often the right call. Shipping a simpler version to test a market, hardcoding a configuration that will need to be dynamic later, skipping a general solution because there is only one customer for it. These are trades, and they can be smart.

The debt that hurts is the kind nobody chose. Code that grew without design, shortcuts nobody remembers taking, patterns copied from an old service because it was the nearest example. That is less debt and more decay.

The difference is whether someone knew the cost when the choice was made.

## Write it down when you take it on

The simplest habit is recording deliberate debt at the moment it is created. A short note in the pull request, a ticket linked to the code, or a line in an architecture decision record: what shortcut we took, why, what it will cost, and what would trigger paying it back.

That last part matters. "When we have a second tenant" or "when this table passes ten million rows" is a far better trigger than "later".

## Describe the cost in terms others care about

Telling a product manager that the code is ugly does not help them decide anything. Telling them that every change to billing takes three days instead of one, or that a category of incident keeps coming back because of a design limitation, does.

I try to frame debt through its effects: slower delivery in a specific area, recurring incidents, onboarding time, security exposure, or cloud cost. Those are things the whole team already cares about.

## Pay it down where the work is

Debt in code nobody touches costs very little. Debt in the part of the system that changes every week costs a lot. So the best place to invest is where active work is happening.

A practical approach is to attach cleanup to feature work in the same area. If a team is about to build three features in the payments module, that is the moment to refactor it, and the cost can be justified by the features themselves.

## Reserve capacity, but spend it well

Many teams reserve a slice of each sprint for maintenance. That works if the slice is used on things that matter. I would rather spend it on a small number of high-impact items than spread it across dozens of minor cleanups that feel productive but change little.

## Avoid the big rewrite reflex

When debt piles up, a full rewrite becomes tempting. Rewrites usually take longer than planned, freeze feature work, and rediscover the edge cases the old code handled quietly. Incremental replacement, where new code grows around the old and gradually takes over, is slower to start but far safer.

## Closing thought

Debt is not a moral failing. Forgetting that you borrowed is.
