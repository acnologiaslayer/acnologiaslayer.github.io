import { useEffect } from "react";
import { OG_IMAGE_DEFAULT, ROBOTS_INDEX, ROBOTS_NOINDEX, type SeoInput } from "./seo";

export type { SeoInput } from "./seo";

function setMeta(attr: "name" | "property", key: string, value: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", value);
}

function setLink(rel: string, href: string) {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", rel);
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

/*
 * Imperatively updates the document's SEO tags in place so there is always
 * exactly one of each (no duplicates when navigating between routes in the SPA).
 * The same tags are also written into the static HTML at build time by
 * scripts/prerender.mjs; this hook keeps them correct after client-side
 * navigation. Route-scoped JSON-LD blocks (data-route-ld) are replaced on
 * mount and cleaned up on unmount. Effects never run during SSR.
 */
export function useSeo({
  title,
  description,
  canonical,
  ogType = "website",
  image = OG_IMAGE_DEFAULT,
  jsonLd,
  noindex = false,
}: SeoInput) {
  const jsonLdKey = jsonLd ? JSON.stringify(Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : "";
  useEffect(() => {
    document.title = title;
    setMeta("name", "description", description);
    setLink("canonical", canonical);
    setMeta("name", "robots", noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX);

    setMeta("property", "og:type", ogType);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:image", image);

    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);

    // Drop any route JSON-LD left by the prerendered HTML or a previous route.
    document.head
      .querySelectorAll('script[type="application/ld+json"][data-route-ld]')
      .forEach((el) => el.remove());

    const scripts: HTMLScriptElement[] = [];
    if (jsonLdKey) {
      for (const item of JSON.parse(jsonLdKey) as unknown[]) {
        const script = document.createElement("script");
        script.type = "application/ld+json";
        script.setAttribute("data-route-ld", "true");
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
        scripts.push(script);
      }
    }

    return () => {
      scripts.forEach((s) => s.remove());
    };
  }, [title, description, canonical, ogType, image, jsonLdKey, noindex]);
}
