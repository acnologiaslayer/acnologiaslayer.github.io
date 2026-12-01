---
slug: securing-an-api-the-basics-teams-still-miss
title: "Securing an API: The Basics Teams Still Miss"
description: The API security fundamentals I still find missing in reviews, from object-level authorisation and input validation to secrets, limits and logging.
date: 2026-10-30
tags: APIs, Backend, Engineering
---

Most API security failures I come across are not sophisticated. They are not zero-days or clever cryptographic attacks. They are basic checks that were never written, usually because everyone assumed someone else handled them.

The good news is that the basics catch most real problems. The bad news is that they need to be applied everywhere, every time.

## Authorise every object, not just every route

Authentication tells you who the caller is. Authorisation tells you what they may do. The most common gap I see is at the object level. An endpoint checks that the user is logged in, then returns `/orders/12345` without checking that order 12345 belongs to them.

Changing an ID in a URL should never reveal another user's data. Every query that loads a resource on behalf of a user needs to scope by ownership or check permissions explicitly. I prefer making this structural, through a data access layer that always takes the current user or tenant, so it cannot be forgotten.

## Do not trust input, including your own clients

Every field from a request is untrusted, even if your own frontend sent it. Validate types, lengths, formats and ranges at the edge, ideally against a schema. Reject unknown fields rather than ignoring them silently, especially on writes.

Mass assignment is a classic issue here. If a request body is bound directly to a database model, a caller can set fields they should not, such as `role` or `isAdmin`. Explicit request models that list allowed fields prevent this.

## Use parameterised queries, always

Injection is old news and still happens. Parameterised queries or a well-used ORM remove most of the risk for SQL. The same thinking applies to anything that builds commands from input: shell calls, template rendering, search queries and LLM prompts that later drive tools.

## Keep secrets out of code and logs

API keys, database passwords and signing secrets belong in a secrets manager, not in repositories, container images or environment files committed by accident. Scan repositories for secrets in CI. Rotate keys regularly and immediately after any suspected leak.

Logs are a quieter leak. Request bodies, headers and tokens often end up in logs that many people can read. Redact sensitive fields at the logging layer.

## Limit everything

Without limits, an API invites abuse. Rate limits per client, request size limits, pagination with a maximum page size, and timeouts on expensive operations protect both security and stability. Endpoints such as login, password reset and OTP verification deserve stricter limits to slow down brute force attempts.

## Return less

Responses often include more data than the client needs, because it was easier to serialise the whole model. Internal IDs, emails of other users, and fields meant for admins can leak this way. Explicit response models, like explicit request models, keep the surface small.

Error messages should be helpful to legitimate users without explaining internals. Stack traces belong in logs, not in responses.

## Get transport and tokens right

HTTPS everywhere, including internal services where practical. Short-lived access tokens with refresh flows rather than long-lived keys for user sessions. Validate token signatures, expiry, issuer and audience, using a maintained library rather than custom code.

## Log security events

Failed logins, permission denials, unusual volumes and changes to sensitive settings should be logged in a way that can be searched and alerted on. When something does go wrong, these records are what let you understand the scope.

## Closing thought

Attackers rarely need a clever trick when a missing check will do. Make the boring checks impossible to forget.
