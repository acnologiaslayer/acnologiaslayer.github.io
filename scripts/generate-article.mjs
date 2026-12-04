#!/usr/bin/env node
/*
 * Automated article generator for Mahir Musleh's writing section.
 *
 * - Reads the tone guide and topic backlog.
 * - Picks the first backlog topic not already published (or asks the model
 *   for a fresh on-brand topic if the backlog is exhausted).
 * - Generates a full article in the configured voice via an LLM API.
 * - Writes a markdown file with frontmatter into src/content/articles.
 *
 * Providers (auto-detected from env):
 *   - ANTHROPIC_API_KEY  -> Anthropic Messages API
 *   - OPENAI_API_KEY     -> OpenAI Chat Completions API
 *
 * Env overrides:
 *   MODEL          override the model name
 *   DRY_RUN=1      print the article instead of writing a file
 *
 * Usage:
 *   node scripts/generate-article.mjs                    generate via an LLM API
 *   node scripts/generate-article.mjs --prompt           print this week's topic
 *        and the full writing prompt as JSON, write nothing
 *   node scripts/generate-article.mjs --from-file a.json write an article that
 *        was written elsewhere (e.g. by the weekly Claude scheduled task)
 *   --kind guide   (with any of the above) a hands-on guide instead: topic
 *        picked at random from scripts/guide-topics.md, guide prompt, and the
 *        "Guide" tag added first
 *
 * --prompt and --from-file pick the topic the same way, so run them on the
 * same checkout: the ledger entry then matches the topic that was written.
 * The article JSON has the shape the prompt asks for: title, description,
 * tags, body.
 */
import { readdir, readFile, rename, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const ARTICLES_DIR = join(root, "src/content/articles");

function slugify(s) {
  return s
    .toLowerCase()
    .replace(/['".,:;!?()]/g, "")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function frontmatter(raw) {
  const m = /^---\s*\n([\s\S]*?)\n---/.exec(raw);
  if (!m) return {};
  const out = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    out[line.slice(0, i).trim()] = line
      .slice(i + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
  }
  return out;
}

async function existingArticles() {
  let files = [];
  try {
    files = (await readdir(ARTICLES_DIR)).filter((f) => f.endsWith(".md"));
  } catch {
    return [];
  }
  const out = [];
  for (const f of files) {
    const raw = await readFile(join(ARTICLES_DIR, f), "utf8");
    const fm = frontmatter(raw);
    out.push({
      slug: fm.slug || f.replace(/\.md$/, ""),
      title: fm.title || "",
    });
  }
  return out;
}

const LEDGER = join(__dirname, "published-topics.json");

async function readLedger() {
  try {
    return JSON.parse(await readFile(LEDGER, "utf8"));
  } catch {
    return {};
  }
}

const norm = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function backlogTopics(topicsRaw, kind = "article") {
  if (kind === "guide") return guideTopics(topicsRaw);
  // Only lines under the "## Topics" heading are real topics; everything
  // above is documentation prose.
  const markerMatch = /^##\s+Topics\s*$/m.exec(topicsRaw);
  const body = markerMatch
    ? topicsRaw.slice(markerMatch.index + markerMatch[0].length)
    : topicsRaw;
  return body
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && l.length > 12 && l.includes(" "));
}

/** Guide topics: every line under the "## AI" and "## Linux" headings. */
function guideTopics(raw) {
  const out = [];
  let inPool = false;
  for (const line of raw.split("\n")) {
    const l = line.trim();
    if (l.startsWith("#")) {
      inPool = /^##\s+(AI|Linux)\s*$/.test(l);
      continue;
    }
    if (inPool && l) out.push(l);
  }
  return out;
}

const isCovered = (t, existing, ledger) => {
  const key = Object.keys(ledger).find((k) => norm(k) === norm(t));
  return Boolean(key && existing.some((a) => a.slug === ledger[key]));
};

/** Guides: a random uncovered topic from both pools, so AI and Linux mix. */
function pickGuideTopic(raw, existing, ledger) {
  const open = guideTopics(raw).filter((t) => !isCovered(t, existing, ledger));
  return open.length ? open[Math.floor(Math.random() * open.length)] : null;
}

function pickTopic(topicsRaw, existing, ledger) {
  const topics = backlogTopics(topicsRaw);
  const done = new Set(Object.keys(ledger).map(norm));
  const existingSlugs = new Set(existing.map((a) => a.slug));
  for (const t of topics) {
    // A topic is covered once the ledger maps it to an article that still
    // exists. The ledger is the source of truth; fuzzy title matching let the
    // same topic be published six times.
    const slug = ledger[Object.keys(ledger).find((k) => norm(k) === norm(t))];
    if (done.has(norm(t)) && slug && existingSlugs.has(slug)) continue;
    return t;
  }
  return null; // exhausted -> caller asks the model for a fresh topic
}

function buildPrompt(toneGuide, topic, existingTitles) {
  return `You are ghost-writing a blog article as Md. Mahir Musleh, a Senior Solution Architect. Follow this tone guide exactly:

${toneGuide}

Already-published titles (do NOT repeat these angles):
${existingTitles.map((t) => `- ${t}`).join("\n") || "- (none yet)"}

Write a complete article on this topic:
"${topic}"

Output STRICT JSON only, no markdown fences, with this exact shape:
{
  "title": "A specific, non-generic title (max 60 chars, no trailing period unless natural)",
  "description": "One-sentence meta description for SEO, 120-155 chars, no em dashes",
  "tags": ["2-3 short tags from: Architecture, Backend, APIs, AI, LLM, Cloud, DevOps, Databases, Distributed Systems, Engineering, Leadership"],
  "body": "The full article in Markdown. Use ## section headings. 700-1100 words. First person. No em dashes. No emojis. No title heading inside the body (the title is separate)."
}`;
}

function buildGuidePrompt(toneGuide, topic, existingTitles) {
  return `You are ghost-writing a hands-on guide as Md. Mahir Musleh, a Senior Solution Architect who uses Linux daily and builds AI systems. Follow this tone guide for voice:

${toneGuide}

Already-published titles (do NOT repeat these angles):
${existingTitles.map((t) => `- ${t}`).join("\n") || "- (none yet)"}

Write a complete, practical guide on this topic:
"${topic}"

Accuracy rules, these matter more than style:
- Every command, config key, flag, package name and API must exist in the current version of the tool. Check them against the official documentation before using them, and say which version the guide was written against.
- Prefer the official install method. Do not invent options. If something differs by distro, say so.
- Never include secrets, real tokens or destructive commands without a clear warning.

Structure the body like this:
- A short intro: what the reader will have at the end and why it is worth it.
- ## What you need (prerequisites, versions)
- Numbered steps as ## sections, each with fenced code blocks (with a language) for commands and config files.
- ## Check it works (how to verify)
- ## When it goes wrong (common problems and fixes)
- A short closing note with one idea to take it further.

Output STRICT JSON only, no markdown fences around the JSON, with this exact shape:
{
  "title": "A specific, practical title (max 60 chars)",
  "description": "One-sentence meta description for SEO, 120-155 chars, no em dashes",
  "tags": ["Guide", then 1-3 short tags from: AI, LLM, Agents, Linux, Hyprland, Dotfiles, Shell, Self-hosting, DevOps],
  "body": "The full guide in Markdown. 1000-1800 words. First person where natural. No em dashes. No emojis. No raw HTML. No title heading inside the body (the title is separate)."
}`;
}

async function callAnthropic(prompt, model) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": process.env.ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: model || "claude-sonnet-5-5",
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.content.map((c) => c.text || "").join("");
}

async function callOpenAI(prompt, model) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: model || "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      response_format: { type: "json_object" },
    }),
  });
  if (!res.ok) throw new Error(`OpenAI ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return data.choices[0].message.content;
}

/*
 * Google Gemini provider. Uses a free API key from https://aistudio.google.com
 * (real free tier, no credit card). Set GEMINI_API_KEY (or GOOGLE_API_KEY).
 * Model defaults to gemini-2.0-flash; override with GEMINI_MODEL.
 */
async function callGemini(prompt) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || "")
    .join("");
  if (!text) throw new Error("Gemini returned no text");
  return text;
}

/*
 * Free, no-auth provider: Pollinations text API (anonymous OpenAI-compatible
 * POST endpoint). No API key or account required. It can be rate-limited or
 * temporarily unavailable, so the caller treats a failure here as "skip",
 * not "fail". See https://github.com/pollinations/pollinations
 */
async function callPollinations(prompt) {
  const res = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages: [
        {
          role: "system",
          content:
            "You are a helpful writing assistant. Always reply with a single valid JSON object and nothing else.",
        },
        { role: "user", content: prompt },
      ],
      // Anonymous requests use the default model; no `model` field on purpose.
      referrer: "arcma.dev",
      json: true,
    }),
  });
  if (!res.ok)
    throw new Error(`Pollinations ${res.status}: ${await res.text()}`);
  const text = await res.text();
  // The endpoint may return an OpenAI-shaped JSON or raw text; handle both.
  try {
    const data = JSON.parse(text);
    if (data?.choices?.[0]?.message?.content)
      return data.choices[0].message.content;
    return text;
  } catch {
    return text;
  }
}

function extractJson(text) {
  // Try the whole text, then the outermost {...}, then a ```json fence.
  // Order matters: guide bodies contain code fences of their own, so a fence
  // must not be mistaken for the JSON wrapper.
  const tries = [];
  const t = String(text).trim();
  tries.push(t);
  const start = t.indexOf("{");
  const end = t.lastIndexOf("}");
  if (start !== -1 && end > start) tries.push(t.slice(start, end + 1));
  const fenced = /^```(?:json)?\s*([\s\S]*?)```\s*$/.exec(t);
  if (fenced) tries.push(fenced[1]);
  for (const c of tries) {
    try {
      return JSON.parse(c);
    } catch {
      /* next */
    }
  }
  throw new Error("No JSON object in model output");
}

function sanitize(md) {
  // Enforce the no-em-dash rule even if the model slips, but leave fenced
  // code alone: commands and config must stay exactly as written.
  return md
    .split(/(```[\s\S]*?```)/g)
    .map((part, i) => (i % 2 ? part : part.replace(/\s?—\s?/g, ", ").replace(/\s?–\s?/g, ", ")))
    .join("");
}

/** Write via a temp file and rename, so an interruption never leaves a
 *  truncated file that would count as a published article. */
async function writeAtomic(path, data) {
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, data);
  await rename(tmp, path);
}

async function main() {
  const args = process.argv.slice(2);
  const kindIdx = args.indexOf("--kind");
  const kind = kindIdx >= 0 ? args[kindIdx + 1] : "article";
  if (kind !== "article" && kind !== "guide") throw new Error('--kind must be "article" or "guide"');
  const toneGuide = await readFile(join(__dirname, "tone-guide.md"), "utf8");
  const topicsRaw = await readFile(
    join(__dirname, kind === "guide" ? "guide-topics.md" : "topics.md"),
    "utf8",
  );
  const existing = await existingArticles();
  const existingTitles = existing.map((a) => a.title).filter(Boolean);
  const ledger = await readLedger();

  const argVal = (flag) => {
    const i = args.indexOf(flag);
    if (i < 0) return null;
    if (!args[i + 1] || args[i + 1].startsWith("--")) throw new Error(`${flag} needs a value`);
    return args[i + 1];
  };
  const fromFile = argVal("--from-file");
  // --topic: the topic printed by --prompt, so the ledger records the topic
  // that was actually written even if the backlog moved in between.
  const givenTopic = argVal("--topic");
  // --from-file must say which topic it wrote: re-picking here could differ
  // from what --prompt chose (guides pick at random).
  if (fromFile && !givenTopic)
    throw new Error('--from-file needs --topic "<the topic --prompt printed, or your concrete fresh topic>"');

  let topic =
    givenTopic ??
    (kind === "guide"
      ? pickGuideTopic(topicsRaw, existing, ledger)
      : pickTopic(topicsRaw, existing, ledger));
  const fromBacklog = givenTopic
    ? backlogTopics(topicsRaw, kind).some((t) => norm(t) === norm(givenTopic))
    : Boolean(topic);
  if (fromBacklog) {
    const key = Object.keys(ledger).find((k) => norm(k) === norm(topic));
    if (key && existing.some((a) => a.slug === ledger[key])) {
      console.error(`Topic already covered by "${ledger[key]}". Nothing to write.`);
      return;
    }
  }
  if (!topic) {
    topic =
      kind === "guide"
        ? "Propose and write a fresh, specific hands-on guide, either an AI implementation or a Linux setup (desktop, Hyprland, dotfiles, shell, self-hosting), not already covered above"
        : "Propose and write about a fresh, specific software-architecture or AI-engineering topic not already covered above";
    console.error("Backlog exhausted; asking the model for a fresh topic.");
  } else {
    console.error(`Topic: ${topic}`);
  }

  const prompt = (kind === "guide" ? buildGuidePrompt : buildPrompt)(toneGuide, topic, existingTitles);

  if (args.includes("--prompt")) {
    console.log(JSON.stringify({ kind, topic, fromBacklog, prompt }, null, 2));
    return;
  }

  // Provider chain: prefer a configured key-based provider (best quality),
  // otherwise fall back to the free, no-auth provider. The
  // FREE_ONLY=1 env forces the free provider even if a key is present.
  const providers = [];
  if (fromFile) {
    providers.push([`file ${fromFile}`, () => readFile(fromFile, "utf8")]);
  } else {
    if (!process.env.FREE_ONLY) {
      if (process.env.ANTHROPIC_API_KEY)
        providers.push([
          "Anthropic",
          () => callAnthropic(prompt, process.env.MODEL),
        ]);
      if (process.env.OPENAI_API_KEY)
        providers.push(["OpenAI", () => callOpenAI(prompt, process.env.MODEL)]);
    }
    // Google Gemini: free tier, used whenever a key is present.
    if (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY)
      providers.push(["Gemini (free tier)", () => callGemini(prompt)]);
    // Free, no-auth provider always available as a last resort.
    providers.push(["Pollinations (free)", () => callPollinations(prompt)]);
  }

  let raw = null;
  let article = null;
  for (const [name, call] of providers) {
    try {
      console.log(`Trying provider: ${name}`);
      raw = await call();
      article = extractJson(raw);
      if (article?.title && article?.body) {
        console.log(`Generated with ${name}.`);
        break;
      }
      console.warn(`${name} returned unusable output; trying next provider.`);
      console.warn(String(raw).slice(0, 300));
      article = null;
    } catch (e) {
      console.warn(`${name} failed: ${e.message}`);
      if (raw) console.warn(String(raw).slice(0, 300));
      raw = null;
      article = null;
    }
  }

  if (!article) {
    // No provider succeeded. Skip cleanly so the scheduled job stays green.
    // To guarantee generation, add ANTHROPIC_API_KEY or OPENAI_API_KEY as a
    // repo secret (see README).
    // Fail the run so GitHub emails you. A green-but-empty run is how the
    // blog went quiet for two months without anyone noticing.
    // Set ALLOW_SKIP=1 to restore the old silent-skip behaviour.
    console.error("No provider produced a valid article this run.");
    if (process.env.ALLOW_SKIP) return;
    process.exit(1);
  }

  const slug = slugify(article.title);
  if (existing.some((a) => a.slug === slug)) {
    console.log(
      `Article "${slug}" already exists. Skipping to avoid duplicate.`,
    );
    return;
  }

  const rawTags = Array.isArray(article.tags) ? article.tags.map(String) : [];
  // Guides always carry the "Guide" tag first (the Writing page filters on it).
  const tags =
    kind === "guide"
      ? ["Guide", ...rawTags.filter((t) => t.toLowerCase() !== "guide")].slice(0, 4)
      : rawTags.length
        ? rawTags.slice(0, 3)
        : ["Architecture"];
  const body = sanitize(String(article.body).trim());
  const description = sanitize(
    String(article.description || "").trim(),
  ).replace(/"/g, "'");
  const title = String(article.title).trim().replace(/"/g, "'");

  const md = `---
slug: ${slug}
title: ${title}
description: ${description}
date: ${todayISO()}
tags: ${tags.join(", ")}
---

${body}
`;

  if (process.env.DRY_RUN) {
    console.log("\n----- DRY RUN -----\n");
    console.log(md);
    return;
  }

  // Ledger first: an entry whose article file is missing doesn't count as
  // covered (pickTopic checks the slug exists), so a failed article write
  // leaves the topic open instead of leaving an article with no ledger entry.
  // Fresh topics are recorded too (when given as a concrete --topic, not the
  // generic "Propose ..." placeholder), so the history stays complete.
  if (fromBacklog || (givenTopic && !/^Propose and write/i.test(givenTopic))) {
    ledger[topic] = slug;
    await writeAtomic(LEDGER, JSON.stringify(ledger, null, 2) + "\n");
  }
  const outPath = join(ARTICLES_DIR, `${slug}.md`);
  await writeAtomic(outPath, md);
  console.log(`Wrote ${outPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
