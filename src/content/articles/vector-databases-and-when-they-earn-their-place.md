---
slug: vector-databases-and-when-they-earn-their-place
title: Vector Databases and When They Earn Their Place
description: When a dedicated vector database is worth the extra moving part, and when a vector index in the database you already run is the better call.
date: 2026-09-18
tags: AI, Databases, Architecture
---

Almost every AI project I review has a vector database in its architecture diagram. In many of them it is the first infrastructure decision made, before anyone has measured how many vectors there will be or how they will be queried.

Vector search is genuinely useful. A separate vector database is a choice with costs, and it should be made for the same reasons you would add any other datastore.

## What a vector database actually does

At its core, it stores embeddings and answers "find the nearest neighbours to this vector" quickly. Exact nearest neighbour search is slow at scale, so these systems use approximate indexes, such as HNSW graphs or inverted file indexes, that trade a little accuracy for a lot of speed.

On top of that, the good ones handle metadata filtering, updates and deletes, replication, and hybrid search that combines vectors with keyword matching.

## Start with what you already run

Many teams already have PostgreSQL. With a vector extension, it can store embeddings next to the rows they describe and build approximate indexes over them. For a few hundred thousand or a few million vectors, that is often enough.

The advantages are practical. One backup strategy, one access control model, transactional consistency between a document and its embedding, and the ability to filter with normal SQL joins. No new system to monitor, no sync job to keep two stores in step.

Search engines you may already run, such as OpenSearch or Elasticsearch, also offer vector search, which is useful if you need strong keyword search alongside it.

## When a dedicated system earns its place

I reach for a dedicated vector database when one or more of these is true:

- The vector count is large, in the tens or hundreds of millions, and growing.
- Query volume is high and latency targets are tight.
- You need heavy metadata filtering at scale without recall falling apart.
- Vector workloads would compete with transactional workloads on the same database.
- The team wants managed scaling for this workload specifically.

Even then, I want numbers first. Build a benchmark with realistic data and queries, measure recall and latency, and compare.

## Retrieval quality matters more than the store

In most retrieval systems I have looked at, the bottleneck in answer quality is not the database. It is chunking, the embedding model, the lack of metadata, or the absence of a reranking step.

Bad chunks give bad neighbours no matter how fast the index is. Splitting documents along natural boundaries, keeping titles and section headings with each chunk, and storing the source and date as metadata usually improves results more than switching vendors.

Hybrid search, combining keyword and vector scores, also helps a lot for queries that contain names, codes or exact phrases that embeddings handle poorly.

## Plan for re-embedding

Embedding models improve, and you will want to change yours. That means re-embedding the whole corpus. Design for it from the start: store the original text, record which model produced each vector, and make the indexing pipeline runnable as a batch job. If you can only add vectors and never rebuild, you are stuck with your first model.

## Keep the source of truth elsewhere

I treat the vector index as a derived view, not the source of truth. The documents live in a primary store, and the index can be rebuilt from them. That keeps deletes and permissions honest, which matters when a user should no longer see a document.

## Closing thought

A vector database is a good tool for a specific scale. Measure your way into it, and you will rarely regret the decision either way.
