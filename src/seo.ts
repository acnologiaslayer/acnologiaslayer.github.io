/*
 * Single source of truth for per-route SEO: titles, descriptions, canonical
 * URLs and JSON-LD. Used both by the client (via useSeo, at runtime) and by the
 * build-time prerender (src/entry-server.tsx -> scripts/prerender.mjs), so the
 * static HTML and the hydrated app always agree.
 *
 * Canonical URLs use a trailing slash for every non-root route because GitHub
 * Pages serves dist/<path>/index.html at /<path>/ with HTTP 200 and answers
 * /<path> with a 301 to the slash form.
 */
import type { Article } from "./content";
import type { Project } from "./data";

export const SITE_URL = "https://arcma.dev";
export const OG_IMAGE_DEFAULT = `${SITE_URL}/og-image.png`;
export const ROBOTS_INDEX =
  "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1";
export const ROBOTS_NOINDEX = "noindex, nofollow";

export type JsonLd = Record<string, unknown>;

export type SeoInput = {
  title: string;
  description: string;
  canonical: string;
  ogType?: "website" | "article";
  image?: string;
  jsonLd?: JsonLd | JsonLd[];
  noindex?: boolean;
  /** Extra static-only <head> markup (e.g. keywords, verification placeholders). */
  extraHead?: string;
};

// Path helpers (trailing slash, matching what GitHub Pages serves with 200).
export const writingPath = () => "/writing/";
export const articlePath = (slug: string) => `/writing/${slug}/`;
export const casePath = (slug: string) => `/work/${slug}/`;
export const abs = (path: string) => `${SITE_URL}${path}`;

const PERSON_ID = `${SITE_URL}/#person`;
const SERVICE_ID = `${SITE_URL}/#service`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const authorRef = { "@type": "Person", "@id": PERSON_ID, name: "Md. Mahir Musleh", url: `${SITE_URL}/` };

function breadcrumbs(items: { name: string; url: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

export function homeSeo(): SeoInput {
  return {
    title: "Mahir Musleh — Senior Solution Architect | Backend, Cloud & AI",
    description:
      "Senior Solution Architect with 12+ years building scalable backend systems, cloud infrastructure and AI platforms. Available for select projects and roles.",
    canonical: `${SITE_URL}/`,
    ogType: "website",
    extraHead: [
      `<meta name="keywords" content="Mahir Musleh, Solution Architect, Software Architect, Backend Engineer, AI Engineer, LLM, LangChain, NestJS, System Architecture, Senior Solution Architect, Backend Architecture, Cloud Architecture, AI Systems, Cloud, DevOps, Kubernetes, Technical Lead, Engineering Manager, Dhaka, Bangladesh, hire developer, freelance architect" />`,
      `<!-- Search engine verification: uncomment and paste the token from each console.`,
      `<meta name="google-site-verification" content="GOOGLE_SEARCH_CONSOLE_TOKEN" />`,
      `<meta name="msvalidate.01" content="BING_WEBMASTER_TOKEN" />`,
      `-->`,
    ].join("\n    "),
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        {
          // The home page is Mahir's profile page: tells search engines that
          // this page is about the person, for name and title searches.
          "@type": "ProfilePage",
          "@id": `${SITE_URL}/#profile`,
          url: `${SITE_URL}/`,
          name: "Mahir Musleh — Senior Solution Architect | Backend, Cloud & AI",
          mainEntity: { "@id": PERSON_ID },
          isPartOf: { "@id": WEBSITE_ID },
          inLanguage: "en",
        },
        {
          "@type": "Person",
          "@id": PERSON_ID,
          name: "Md. Mahir Musleh",
          alternateName: ["Mahir Musleh", "Md Mahir Musleh", "arcma"],
          url: `${SITE_URL}/`,
          image: OG_IMAGE_DEFAULT,
          jobTitle: "Senior Solution Architect",
          email: "mailto:arc.mahir@gmail.com",
          description:
            "Senior Solution Architect with 12+ years building scalable backend systems, cloud infrastructure and AI/LLM platforms.",
          hasOccupation: [
            { "@type": "Occupation", name: "Senior Solution Architect", occupationLocation: { "@type": "City", name: "Dhaka" } },
            { "@type": "Occupation", name: "Software Architect" },
            { "@type": "Occupation", name: "Technical Lead" },
            { "@type": "Occupation", name: "Engineering Manager" },
          ],
          worksFor: { "@type": "Organization", name: "Intelligent Machines" },
          address: {
            "@type": "PostalAddress",
            addressLocality: "Dhaka",
            addressCountry: "Bangladesh",
          },
          sameAs: ["https://github.com/acnologiaslayer", "https://linkedin.com/in/mahir009"],
          knowsAbout: [
            "Solution Architecture",
            "Software Architecture",
            "Enterprise Architecture",
            "System Design",
            "Distributed Systems",
            "Technical Leadership",
            "Engineering Management",
            "Team Leadership",
            "Backend Engineering",
            "API Design",
            "Artificial Intelligence",
            "Large Language Models",
            "LangChain",
            "Cloud Infrastructure",
            "DevOps",
            "Kubernetes",
            "Microservices",
          ],
          knowsLanguage: ["English", "Bengali"],
        },
        {
          "@type": "ProfessionalService",
          "@id": SERVICE_ID,
          name: "Mahir Musleh — Solution Architecture & Engineering",
          url: `${SITE_URL}/`,
          image: OG_IMAGE_DEFAULT,
          description:
            "Solution architecture, backend engineering, cloud infrastructure and AI/LLM system design.",
          founder: { "@id": PERSON_ID },
          employee: { "@id": PERSON_ID },
          email: "arc.mahir@gmail.com",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Dhaka",
            addressCountry: "Bangladesh",
          },
          areaServed: "Worldwide",
          sameAs: ["https://github.com/acnologiaslayer", "https://linkedin.com/in/mahir009"],
        },
        {
          "@type": "WebSite",
          "@id": WEBSITE_ID,
          name: "Mahir Musleh — Portfolio",
          url: `${SITE_URL}/`,
          author: { "@id": PERSON_ID },
          inLanguage: "en",
        },
      ],
    },
  };
}

export function writingSeo(): SeoInput {
  const url = abs(writingPath());
  return {
    title: "Writing — Mahir Musleh | Notes on Architecture, Backend & AI",
    description:
      "Essays and notes from Mahir Musleh on software architecture, backend engineering, APIs, and building reliable AI systems.",
    canonical: url,
    ogType: "website",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "Blog",
        name: "Mahir Musleh — Writing",
        url,
        author: authorRef,
      },
      breadcrumbs([
        { name: "Home", url: `${SITE_URL}/` },
        { name: "Writing", url },
      ]),
    ],
  };
}

export function articleSeo(article: Article | undefined, slug: string | undefined): SeoInput {
  const canonical = abs(articlePath(article?.slug || slug || ""));
  if (!article) {
    return { title: "Article not found", description: "", canonical, ogType: "article", noindex: true };
  }
  return {
    title: `${article.title} | Mahir Musleh`,
    description: article.description,
    canonical,
    ogType: "article",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.description,
        datePublished: article.date,
        dateModified: article.date,
        url: canonical,
        image: OG_IMAGE_DEFAULT,
        keywords: article.tags.join(", "),
        author: authorRef,
        publisher: authorRef,
        mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
      },
      breadcrumbs([
        { name: "Home", url: `${SITE_URL}/` },
        { name: "Writing", url: abs(writingPath()) },
        { name: article.title, url: canonical },
      ]),
    ],
  };
}

export function caseStudySeo(project: Project | undefined, slug: string | undefined): SeoInput {
  const canonical = abs(casePath(project?.slug || slug || ""));
  if (!project) {
    return { title: "Case study not found", description: "", canonical, ogType: "article", noindex: true };
  }
  const title = `${project.title} — Case Study | Mahir Musleh`;
  return {
    title,
    description: project.summary,
    canonical,
    ogType: "article",
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CreativeWork",
        name: project.title,
        headline: title,
        description: project.summary,
        url: canonical,
        image: OG_IMAGE_DEFAULT,
        dateCreated: project.year,
        keywords: project.tags.join(", "),
        about: project.category,
        author: authorRef,
        creator: authorRef,
      },
      breadcrumbs([
        // No standalone /work/ index page exists, so the trail is Home > case study.
        { name: "Home", url: `${SITE_URL}/` },
        { name: project.title, url: canonical },
      ]),
    ],
  };
}

export function adminSeo(): SeoInput {
  return {
    title: "Admin | Mahir Musleh",
    description: "Private admin panel.",
    canonical: abs("/admin/"),
    noindex: true,
  };
}

/* ---------- static <head> rendering (build-time only) ---------- */

function esc(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Serialise JSON-LD safely for embedding inside a <script> element. */
export function jsonLdScript(data: JsonLd) {
  const json = JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
  return `<script type="application/ld+json" data-route-ld="true">${json}</script>`;
}

export function renderHeadTags(seo: SeoInput): string {
  const image = seo.image || OG_IMAGE_DEFAULT;
  const ogType = seo.ogType || "website";
  const lines = [
    `<title>${esc(seo.title)}</title>`,
    `<meta name="description" content="${esc(seo.description)}" />`,
    `<meta name="robots" content="${seo.noindex ? ROBOTS_NOINDEX : ROBOTS_INDEX}" />`,
    `<link rel="canonical" href="${esc(seo.canonical)}" />`,
    `<meta property="og:type" content="${ogType}" />`,
    `<meta property="og:site_name" content="Mahir Musleh" />`,
    `<meta property="og:url" content="${esc(seo.canonical)}" />`,
    `<meta property="og:title" content="${esc(seo.title)}" />`,
    `<meta property="og:description" content="${esc(seo.description)}" />`,
    `<meta property="og:image" content="${esc(image)}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="Mahir Musleh — Architect. Build. Scale." />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(seo.title)}" />`,
    `<meta name="twitter:description" content="${esc(seo.description)}" />`,
    `<meta name="twitter:image" content="${esc(image)}" />`,
    `<meta name="twitter:image:alt" content="Mahir Musleh — Architect. Build. Scale." />`,
  ];
  if (seo.extraHead) lines.push(seo.extraHead);
  const ld = seo.jsonLd ? (Array.isArray(seo.jsonLd) ? seo.jsonLd : [seo.jsonLd]) : [];
  for (const item of ld) lines.push(jsonLdScript(item));
  return lines.join("\n    ");
}
