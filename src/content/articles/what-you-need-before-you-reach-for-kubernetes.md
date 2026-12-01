---
slug: what-you-need-before-you-reach-for-kubernetes
title: What You Need Before You Reach for Kubernetes
description: The foundations a team should have in place before adopting Kubernetes, and the signs that a simpler platform would serve them better for now.
date: 2026-09-29
tags: Cloud, DevOps, Architecture
---

Kubernetes is a remarkable piece of engineering. It is also a platform for building platforms, and many teams adopt it before they have the problems it solves. The result is a small team spending a large share of its time operating a cluster instead of shipping product.

I run Kubernetes in production and I like it. I also tell teams, fairly often, that they are not ready for it yet.

## What Kubernetes actually gives you

At its best, Kubernetes gives you a consistent way to run many services: scheduling across machines, self-healing when containers die, rolling deploys, service discovery, autoscaling, and a declarative model where you describe the desired state and the system works towards it.

Those benefits grow with the number of services and teams. For three services and one team, most of them are available from simpler platforms with far less to operate.

## Foundations that should come first

Before adopting Kubernetes, I want to see these in place:

- **Containerised builds** that are reproducible and fast. If building an image is fragile, orchestrating it will not help.
- **Stateless services** where possible, with state in managed databases, caches and object storage.
- **Configuration through environment** rather than files baked into hosts, and secrets kept out of images.
- **Health checks** that actually reflect whether the service can do its job.
- **Centralised logs and metrics**, because pods come and go and you cannot SSH into yesterday's container.
- **CI/CD with infrastructure as code**, so cluster changes are reviewed like any other change.

Teams that have these find Kubernetes a natural next step. Teams that do not find it multiplies every existing problem.

## The real costs

The obvious cost is the cluster. The bigger cost is knowledge. Networking, ingress, certificates, resource requests and limits, RBAC, upgrades every few months, and a constant stream of add-ons for things like secrets, autoscaling and policy. Managed offerings remove the control plane burden, but not the rest.

Someone has to own this. If nobody on the team wants that job, or there is no budget for a platform function, that is a strong signal.

## Simpler options often win early

Managed container platforms such as Cloud Run, App Runner, ECS with Fargate, or a good PaaS give you containers, autoscaling and rolling deploys with very little to operate. For many products they are enough for years. Moving from them to Kubernetes later is not hard if your services are already containerised and stateless.

## Signs you are ready

I start recommending Kubernetes when several of these are true: many services owned by multiple teams, a need for consistent deployment and networking policies across them, workloads with unusual scheduling needs such as GPUs or batch jobs, portability requirements across clouds or on-premises, and people with the time and interest to run a platform.

## If you do adopt it

Keep it boring. Use a managed control plane. Start with a small set of well-understood add-ons and resist installing everything you read about. Set resource requests and limits from day one. Template deployments through Helm or Kustomize so teams are not writing raw YAML from scratch. And plan upgrades as routine work, because falling behind on versions is how clusters become frightening.

## Closing thought

Kubernetes rewards teams that are already disciplined. It rarely creates the discipline for them.
