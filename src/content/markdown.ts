import { Marked } from "marked";

/**
 * The one Markdown renderer for articles (site and admin preview).
 * Article bodies are inserted with dangerouslySetInnerHTML, so raw HTML in
 * Markdown is escaped (shown as text, never executed) and link/image URLs
 * are limited to http(s), mailto, site-relative and in-page anchors.
 */
const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const SAFE_URL = /^(https?:|mailto:|\/(?!\/)|#)/i;

const md = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
  },
  walkTokens(token) {
    if ((token.type === "link" || token.type === "image") && !SAFE_URL.test(token.href.trim())) {
      token.href = "#";
    }
  },
});

export const renderMarkdown = (src: string): string => md.parse(src, { async: false }) as string;
