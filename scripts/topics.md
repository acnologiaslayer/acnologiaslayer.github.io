# Topic backlog

The generator reads only the lines under the "## Topics" heading. It picks the
first topic not yet published (matched loosely against existing article
titles/slugs), writes an article, and leaves the list untouched (dedupe is by
what already exists in src/content/articles). When the list runs low, the
generator asks the model to propose a fresh, on-brand topic.

Idempotent by design: safe to run on a schedule; it keeps producing the next
unpublished topic.

## Topics

Idempotency in distributed systems, and why it saves you
Choosing between SQL and NoSQL without the dogma
How I think about caching layers
Message queues: when you actually need one
Database indexing, explained through the queries you run
Rate limiting strategies that do not punish good users
The cost of microservices nobody warns you about
Observability: logs, metrics, and traces without drowning
Feature flags as an architecture tool, not just a toggle
Designing for failure: timeouts, retries, and circuit breakers
Schema migrations without downtime
Building an internal platform your team actually uses
Vector databases and when they earn their place
Prompt engineering is not enough: structuring LLM systems
Evaluating LLM output: moving past "it seems good"
Kubernetes: what you need before you reach for it
Infrastructure as code and the discipline it forces
API versioning strategies that age well
The read-write split and when it helps
Event-driven architecture without the chaos
Technical debt as a deliberate decision
Onboarding engineers through your codebase conventions
Backpressure and flow control in high-throughput systems
Multi-tenancy patterns for SaaS backends
Securing an API: the basics teams still miss
The outbox pattern for reliable events
Sagas: keeping data consistent across services
Improving retrieval quality in RAG systems
The modular monolith as a starting point
Designing tools for LLM agents
Canary releases and progressive delivery
Secrets management done properly
Designing for cloud cost from the start

How I run architecture reviews that teams don't dread
From senior engineer to tech lead: what actually changes
Writing technical design docs that get decisions made
Growing an engineering team from a handful of people to dozens
Technical debt as a portfolio: how I decide what to pay down
Running a platform team that product teams actually want to use
Estimating large software projects without lying to anyone
Hiring senior engineers: what I look for in a system design interview
Aligning engineering and business goals as a solution architect
Build vs buy: a framework for architecture decisions
How to lead an incident and run a blameless postmortem
Migrating a monolith to services without stopping delivery
