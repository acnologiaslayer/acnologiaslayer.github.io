---
slug: improving-retrieval-quality-in-rag-systems
title: Improving Retrieval Quality in RAG Systems
description: Practical levers for better retrieval in RAG systems, from chunking and metadata to hybrid search, reranking and measuring recall properly.
date: 2026-11-10
tags: AI, LLM, Architecture
---

When a retrieval augmented generation system gives a bad answer, the first instinct is to blame the model or the prompt. In my experience, the cause is more often upstream. The model never saw the right information, because retrieval did not find it.

A model cannot answer well from the wrong context. So improving retrieval is usually the highest-leverage work in a RAG project.

## Measure retrieval on its own

The first step is to separate retrieval quality from answer quality. Build a set of questions, and for each one record which documents or passages contain the answer. Then measure whether retrieval returns those passages in the top results.

Recall at k, the share of questions where a relevant passage appears in the top k results, is a simple and useful metric. Once you have it, every change to chunking, embeddings or search can be tested directly, without the noise of the generation step.

## Chunk along meaning, not character counts

Splitting documents every few hundred characters is easy and often poor. It cuts sentences in half, separates a heading from its content, and mixes unrelated topics in one chunk.

Better results usually come from splitting along the document's own structure: sections, headings, paragraphs, list items, or table rows. Keeping the title and section heading attached to each chunk gives it context. For long sections, a modest overlap between chunks helps preserve meaning across boundaries.

There is no perfect chunk size. Measure a few options on your own data.

## Metadata is half the search

Embeddings capture meaning, but many questions depend on facts that are better handled as metadata: product, region, document type, version, date, access level. Storing these alongside each chunk lets you filter before or during the vector search.

A question about the current refund policy should not retrieve last year's version. A filter on status or date handles that far more reliably than hoping the embedding notices.

## Combine keyword and vector search

Vector search is good at paraphrase and weak at exact terms. Product codes, error messages, names and acronyms often retrieve poorly from embeddings alone. Keyword search, such as BM25, handles them well.

Hybrid search runs both and merges the results, often using reciprocal rank fusion. In most systems I have worked on, this was one of the largest single improvements.

## Rerank the shortlist

First-stage retrieval is optimised for speed over a large collection. A reranking model, usually a cross-encoder, looks at the query and each candidate together and scores relevance more accurately. Retrieving a wider set, such as fifty candidates, then reranking to the best five gives the generator better context without a large cost.

## Rewrite the query when needed

User questions are often short, vague or conversational. "What about for enterprise?" makes no sense without the previous turn. Rewriting the query using conversation history, or expanding it into a few variants, improves retrieval for multi-turn assistants. Keep this step simple and measure it, since it adds latency.

## Respect permissions at retrieval time

Retrieval must only return content the user is allowed to see. Filtering by access level in the search itself is safer than filtering afterwards, and it prevents restricted text from ever reaching the model's context.

## Keep the index fresh

Stale indexes cause quiet errors. Documents change, get deleted or are replaced. An indexing pipeline that tracks source updates, removes deleted content and can be rerun in full when you change chunking or embedding models is part of the system, not a one-time script.

## Closing thought

Most RAG answers are only as good as the five passages you chose to show the model. Spend your effort choosing them well.
