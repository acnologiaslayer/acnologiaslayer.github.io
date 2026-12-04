/* eslint-disable react/only-export-components -- build-time module, never hot-reloaded */
/*
 * Build-time server entry. Bundled by `vite build --ssr` and driven by
 * scripts/prerender.mjs, which writes one static HTML file per public route.
 * Not shipped to the browser.
 */
import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import App from "./App";
import { articles, articleRedirects } from "./content";
import { projects, caseStudyRedirects } from "./data";
import {
  SITE_URL,
  abs,
  adminSeo,
  articlePath,
  articleSeo,
  casePath,
  caseStudySeo,
  homeSeo,
  renderHeadTags,
  writingPath,
  writingSeo,
  type SeoInput,
} from "./seo";

export type Page = { path: string; seo: SeoInput; lastmod?: string };

/** Every public, indexable route, with the SEO data for its <head>. */
export function getPages(): Page[] {
  return [
    { path: "/", seo: homeSeo() },
    { path: writingPath(), seo: writingSeo() },
    ...projects.map((p) => ({ path: casePath(p.slug), seo: caseStudySeo(p, p.slug) })),
    ...articles.map((a) => ({ path: articlePath(a.slug), seo: articleSeo(a, a.slug), lastmod: a.date })),
  ];
}

/** Old article slugs -> canonical target path. */
export function getRedirects(): { from: string; to: string; toUrl: string }[] {
  const pairs = [
    ...Object.entries(articleRedirects).map(([from, to]) => [articlePath(from), articlePath(to)]),
    ...Object.entries(caseStudyRedirects).map(([from, to]) => [casePath(from), casePath(to)]),
  ];
  return pairs.map(([from, to]) => ({ from, to, toUrl: abs(to) }));
}

export function getAdminHead(): string {
  return renderHeadTags(adminSeo());
}

export function render(url: string): string {
  return renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
}

export { renderHeadTags, SITE_URL };
