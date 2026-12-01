---
slug: api-versioning-strategies-that-age-well
title: API Versioning Strategies That Age Well
description: How I approach API versioning, from designing for additive change to choosing between URL and header versions and retiring old versions politely.
date: 2026-10-06
tags: APIs, Backend, Architecture
---

API versioning debates usually focus on where the version goes. URL path, header, query parameter. That choice matters less than people think. What matters is how often you need a new version at all, and how you retire the old one.

The best versioning strategy is one you rarely have to use.

## Design for additive change

Most API changes can be made without breaking anyone if the contract allows for it. Adding a new optional field to a response, a new optional parameter to a request, or a new endpoint is safe, as long as clients follow one rule: ignore fields you do not recognise.

I state that rule explicitly in API documentation and in SDKs. Then I avoid the changes that do break clients:

- Removing or renaming a field.
- Changing a field's type or meaning.
- Making an optional field required.
- Changing error formats or status codes for existing cases.
- Adding a new value to an enum that clients may switch on without a default.

That last one is easy to miss. If clients handle enums strictly, a new value is a breaking change, so document that enums may grow.

## When you do need a version

Sometimes a breaking change is the right call, because the original design was wrong or a domain concept changed. Then you need a version, and a choice of where to put it.

**URL versioning** such as `/v2/orders` is the most visible. It is easy to route, easy to cache, and easy for people to understand. It encourages versioning the whole API at once, which can be heavy.

**Header versioning** keeps URLs stable and can be finer grained. It is less visible, harder to test in a browser, and easier for clients to forget.

**Date-based versions**, where a client pins to a release date and the server translates responses for older dates, work very well for public APIs with many clients. They take more engineering on the server side.

For internal APIs, I usually pick URL versions for simplicity. For public APIs with long-lived integrations, I like date-based versions with a translation layer.

## Keep versions thin

Running two complete copies of your business logic for v1 and v2 is a maintenance trap. I prefer one core implementation and thin adapters at the edge that translate older request and response shapes into the current model. Old versions then cost little to keep alive, and fixes land once.

## Know who is calling

You cannot retire a version you cannot measure. Every request should carry a client identifier, and your metrics should break traffic down by version and client. When it is time to deprecate, you need to know exactly who to contact.

## Deprecate politely

A good deprecation has a clear timeline, written notice, and reminders. I like returning a deprecation header and a sunset date on responses from old versions, so client developers see the warning in their own logs. Give generous lead time for external clients, publish a migration guide with concrete examples, and keep the old version stable until the date arrives.

For internal clients, a short list of owners and a tracked migration ticket per team usually gets it done.

## Contracts deserve tests

Breaking changes often slip in by accident. Contract tests, or schema comparison in CI using an OpenAPI or protobuf definition, catch removed fields and changed types before they ship. This is one of the cheapest safety nets in API work.

## Closing thought

A version number is an apology for a change you could not make safely. Design so you need to apologise rarely.
