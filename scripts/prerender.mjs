#!/usr/bin/env node
/*
 * Build-time prerender. Runs after `vite build` (client -> dist/) and
 * `vite build --ssr src/entry-server.tsx` (server bundle -> dist-ssr/).
 *
 * For every public route it renders the React tree with react-dom/server +
 * StaticRouter and writes dist/<route>/index.html containing the page markup
 * and its per-page <head> tags (src/seo.ts). The client then hydrates it.
 *
 * Also writes:
 *  - dist/admin/index.html: empty app shell, noindex (client-rendered only)
 *  - dist/writing/<old-slug>/index.html for removed duplicate articles:
 *    canonical + meta refresh + JS redirect to the replacement article
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(root, "dist");
const ssrDir = join(root, "dist-ssr");

const HEAD_MARK = "<!--app-head-->";
const HTML_MARK = "<!--app-html-->";

// Each path segment must be a plain slug: letters, digits and hyphens, not
// starting with a hyphen. This rejects "..", ".", empty segments and anything
// with separators, so frontmatter cannot point a page outside its folder.
const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9-]*$/;

function outFile(routePath) {
  // "/" -> dist/index.html, "/writing/x/" -> dist/writing/x/index.html
  const clean = routePath.replace(/^\/+|\/+$/g, "");
  if (clean !== "") {
    for (const seg of clean.split("/")) {
      if (!SAFE_SEGMENT.test(seg)) {
        throw new Error(`Unsafe route path "${routePath}": segment "${seg}" is not a plain slug`);
      }
    }
  }
  const file = resolve(distDir, clean, "index.html");
  const rel = relative(distDir, file);
  if (rel.startsWith("..") || isAbsolute(rel)) {
    throw new Error(`Route "${routePath}" resolves outside dist: ${file}`);
  }
  return file;
}

async function write(file, html) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

function fill(template, head, body) {
  if (!template.includes(HEAD_MARK) || !template.includes(HTML_MARK)) {
    throw new Error("dist/index.html is missing the <!--app-head--> / <!--app-html--> markers");
  }
  return template.replace(HEAD_MARK, () => head).replace(HTML_MARK, () => body);
}

function escAttr(s) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function redirectPage(toUrl, toPath) {
  const href = escAttr(toUrl);
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Redirecting…</title>
    <link rel="canonical" href="${href}" />
    <script>location.replace(${JSON.stringify(toPath)} + location.search + location.hash);</script>
    <!-- No-JavaScript fallback only. A static refresh cannot read the query
         string, so the script above, which keeps it, handles every JS visitor. -->
    <noscript><meta http-equiv="refresh" content="0; url=${href}" /></noscript>
  </head>
  <body>
    <p>This article has moved to <a href="${href}">${href}</a>.</p>
  </body>
</html>
`;
}

async function main() {
  const server = await import(pathToFileURL(join(ssrDir, "entry-server.js")).href);
  const template = await readFile(join(distDir, "index.html"), "utf8");

  const pages = server.getPages();
  const seen = new Set();
  for (const page of pages) {
    if (seen.has(page.path)) throw new Error(`Duplicate route ${page.path}`);
    seen.add(page.path);
    const body = server.render(page.path);
    if (!body || body.length < 200) throw new Error(`Suspiciously empty render for ${page.path}`);
    const head = server.renderHeadTags(page.seo);
    await write(outFile(page.path), fill(template, head, body));
  }

  // /admin: client-only, never indexed. Empty #root so main.tsx mounts fresh.
  await write(outFile("/admin/"), fill(template, server.getAdminHead(), ""));

  const redirects = server.getRedirects();
  for (const r of redirects) {
    if (seen.has(r.from)) throw new Error(`Redirect source ${r.from} is also a live page`);
    await write(outFile(r.from), redirectPage(r.toUrl, r.to));
  }

  // The sitemap (scripts/generate-sitemap.mjs, run as prebuild) must list
  // exactly the prerendered canonical URLs, nothing more and nothing less.
  const sitemap = await readFile(join(distDir, "sitemap.xml"), "utf8");
  const locs = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  const canon = new Set(pages.map((p) => p.seo.canonical));
  const missing = [...canon].filter((u) => !locs.has(u));
  const extra = [...locs].filter((u) => !canon.has(u));
  if (missing.length || extra.length) {
    throw new Error(
      `sitemap.xml out of sync with prerendered routes.\n  missing: ${missing.join(", ") || "-"}\n  extra: ${extra.join(", ") || "-"}`,
    );
  }

  console.log(
    `prerendered ${pages.length} pages, 1 admin shell, ${redirects.length} redirect stubs`,
  );
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
