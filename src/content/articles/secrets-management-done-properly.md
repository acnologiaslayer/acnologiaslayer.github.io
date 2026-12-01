---
slug: secrets-management-done-properly
title: Secrets Management Done Properly
description: How I handle API keys, passwords and certificates across environments, from central storage and short-lived credentials to rotation and leak response.
date: 2026-11-24
tags: DevOps, Cloud, Engineering
---

Secrets have a habit of spreading. A database password starts in a config file, gets copied into a CI variable, then a teammate's local environment file, then a chat message during an incident. A year later nobody knows how many copies exist, and rotating it feels too risky to attempt.

Good secrets management is mostly about limiting that spread and making change routine.

## Keep one source of truth

Every secret should live in one central system designed for the job, such as a cloud secrets manager or a dedicated vault. Applications fetch secrets from there at startup or runtime. CI pipelines fetch them for deployments. Nothing is copied by hand into other places.

That central store gives you access control, audit logs and versioning in one place. When a secret changes, there is exactly one place to change it.

## Never commit secrets

It sounds obvious and still happens constantly. Keys end up in repositories through test files, example configs, notebooks and commit history. Once a secret has been pushed, even to a private repository, assume it has been seen and rotate it.

Secret scanning in CI and as a pre-commit hook catches most accidents before they leave a laptop. Many code hosts also scan pushes automatically. Turn these on.

## Prefer identity over static keys

The best secret is the one you never have to store. Cloud platforms let workloads authenticate using their own identity, such as IAM roles for compute instances or workload identity in Kubernetes, and receive short-lived credentials automatically.

CI systems can do the same with OIDC federation, exchanging a signed token for temporary cloud credentials instead of storing long-lived access keys. Wherever this is available, I use it.

## Make credentials short-lived

Long-lived credentials are dangerous because a leak stays useful for a long time. Short-lived credentials, issued on demand and expiring within hours, shrink that window. Some secret managers can generate database credentials dynamically for each application instance, which also makes it clear which service did what.

## Rotate before you have to

Rotation is easy to postpone and hard to do under pressure. If the first time you rotate a key is during an incident, it will go badly. I prefer scheduled rotation, automated where possible, so the process is exercised regularly.

Applications need to support it. That means reading secrets at runtime rather than baking them into images, and handling a credential change without a full redeploy, or at least with a smooth restart.

## Least privilege, per service

Each service should have its own credentials with only the permissions it needs. Shared credentials across many services make audits meaningless and turn one compromise into many. Separate credentials per environment, too, so a leaked staging key cannot touch production.

## Keep secrets out of logs and errors

Secrets often leak through observability. Logging full request headers, printing configuration at startup, or including connection strings in error messages can expose them to everyone with log access. Redaction at the logging layer and careful error handling prevent this.

## Have a leak playbook

When a secret leaks, speed matters. A short written playbook helps: identify the secret, rotate it, revoke the old one, check audit logs for misuse, and find out how it leaked. Practising this once makes the real event far calmer.

## Closing thought

A secret is only as safe as its least careful copy. Keep the copies few and the lifetimes short.
