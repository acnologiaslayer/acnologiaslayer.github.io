# Mahir Musleh — Portfolio

Personal portfolio and writing site. React + Vite + TypeScript + Tailwind,
deployed to GitHub Pages via GitHub Actions.

Live: https://arcma.dev/

## Develop

```bash
npm install
npm run dev
```

## Build

```bash
npm run build      # regenerates sitemap.xml, then builds to dist/
```

Deployment is automatic: pushing to `master` runs `.github/workflows/deploy.yml`,
which builds and publishes to GitHub Pages.

## Content

- Case studies: `src/data.ts` (`projects`)
- Experience / skills: `src/data.ts`
- Articles: markdown files in `src/content/articles/*.md`

Each article has YAML frontmatter:

```md
---
slug: my-article
title: My Article Title
description: One-sentence SEO description.
date: 2026-07-29
tags: Architecture, Backend
---

Body in Markdown...
```

## Writing your own articles

You can add your own articles by hand any time. They live alongside the
automated ones and render identically. Two ways:

**A. Locally (recommended if you have the repo cloned):**

```bash
npm run new-article "My Article Title"
# or with tags:
npm run new-article "My Title" -- --tags "Architecture, Backend"
```

This creates `src/content/articles/<slug>.md` with today's date and a
template. Edit the file, then commit and push. Done. To preview before
publishing, run `npm run dev` and open `/writing`.

**B. Directly on GitHub (no local setup):**

1. Go to `src/content/articles/` in the repo on github.com.
2. Click **Add file -> Create new file**.
3. Name it `my-article-slug.md`.
4. Paste the frontmatter block above, then write your Markdown below it.
5. Commit. The site rebuilds and deploys automatically.

The writing list, article page, SEO tags, and sitemap all pick up new files
automatically on the next build. No code changes needed.

## Automated writing (weekly, Claude scheduled task)

A weekly **Claude scheduled task** (set up in Claude, not in this repo) writes
the posts. Each run:

1. `node scripts/generate-article.mjs --prompt` prints the next topic (the
   first line in `scripts/topics.md` not yet in `scripts/published-topics.json`,
   or "propose a fresh topic" when the backlog is used up) and the full writing
   prompt as JSON.
2. Claude writes the article JSON (title, description, tags, body) following
   that prompt and `scripts/tone-guide.md`.
3. `node scripts/generate-article.mjs --from-file article.json --topic "<topic>"`
   writes the Markdown file and the ledger entry through the same code path as
   the API generator (slug, duplicate check, no em dashes, frontmatter).
4. It opens a pull request, waits for the Sourcery review, fixes findings and
   merges; the Deploy workflow publishes the site.

The task skips a week if an article PR from an earlier run is still open, so
two runs never write the same topic. To change the day, time or cadence, edit
the scheduled task in Claude. Hand-written articles coexist with these.

### Weekly guides (Sundays)

A second Claude scheduled task publishes one hands-on guide every Sunday
evening, picked at random from the AI and Linux pools in
`scripts/guide-topics.md` (Hyprland, dotfiles, shell, self-hosting, local
LLMs, agents and so on). It runs the same steps with `--kind guide`: a guide
prompt with accuracy rules (commands and config checked against official
docs, versions stated), the "Guide" tag added first, a `guide/<date>` branch
and PR. Guides sit in Writing; the page's Articles / Guides filter uses that
tag. Add topics to either pool at any time.

`.github/workflows/publish-article.yml` no longer runs on a schedule. It is a
manual fallback that generates through an API provider, commits and deploys.

### AI provider (free option available)

The generator uses a provider chain, first that succeeds wins:

1. **Anthropic (Claude)**, primary, if `ANTHROPIC_API_KEY` is set, then
   **OpenAI** if `OPENAI_API_KEY` is set.
2. **Google Gemini**, if you set `GEMINI_API_KEY` (free tier, recommended).
3. **Pollinations** (free, no auth) as a last-resort fallback.

These apply to the manual fallback workflow and local runs only. If no
provider returns a usable article, the run fails so GitHub emails you (set
`ALLOW_SKIP=1` to skip quietly instead).

**Recommended free setup (Google Gemini):**

1. Create a free API key at https://aistudio.google.com (no credit card).
2. In the GitHub repo: **Settings -> Secrets and variables -> Actions -> New
   repository secret**.
3. Add `GEMINI_API_KEY` with your key as the value.

For paid providers instead, add `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` the
same way. Set `FREE_ONLY=1` to skip paid providers even when their keys exist.

### Manual controls

- Run now: **Actions -> Publish article -> Run workflow**.
- Preview without committing: run the workflow with `dry_run = true`.
- Locally: `GEMINI_API_KEY=... npm run generate-article`
  (add `DRY_RUN=1` to print instead of writing a file).

### Tuning

- Voice: `scripts/tone-guide.md`
- Topics: `scripts/topics.md` (lines under `## Topics`)
- Schedule / cadence: the Claude scheduled task
- Model: `MODEL` (Anthropic/OpenAI) or `GEMINI_MODEL` (defaults:
  `claude-sonnet-5-5` / `gpt-4o-mini` / `gemini-flash-latest`)

