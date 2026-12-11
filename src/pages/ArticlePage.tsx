import { useEffect, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { getArticle, articles, articleRedirects } from "../content";
import { useSeo } from "../useSeo";
import { articleSeo } from "../seo";
import { Magnetic } from "../components/primitives";
import { IconArrowUpRight } from "../components/icons";
import Navbar from "../components/Navbar";

// Non-secret hint set by the admin panel when signed in (see src/admin/github.ts).
// The token itself lives in sessionStorage and is never read here.
const ADMIN_ACTIVE_KEY = "admin_active";

/* True when an admin session is active in this browser. Reactive to focus and
   storage so the Edit control appears/disappears after signing in or out. */
function useIsAdmin() {
  const read = () => {
    try {
      return !!localStorage.getItem(ADMIN_ACTIVE_KEY);
    } catch {
      return false;
    }
  };
  const [isAdmin, setIsAdmin] = useState(false);
  useEffect(() => {
    const update = () => setIsAdmin(read());
    update();
    window.addEventListener("focus", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("focus", update);
      window.removeEventListener("storage", update);
    };
  }, []);
  return isAdmin;
}

function formatDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

export default function ArticlePage() {
  const { slug } = useParams();
  const redirectTo = slug ? articleRedirects[slug] : undefined;
  if (redirectTo) return <Navigate to={`/writing/${redirectTo}/`} replace />;
  return <ArticleView slug={slug} />;
}

function ArticleView({ slug }: { slug: string | undefined }) {
  const article = getArticle(slug || "");
  const index = articles.findIndex((a) => a.slug === slug);
  const next = articles[(index + 1) % articles.length];
  const isAdmin = useIsAdmin();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  useSeo(articleSeo(article, slug));

  if (!article) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
        <p className="font-display text-2xl font-semibold">Article not found.</p>
        <Link to="/writing/" className="rounded-full bg-fg px-6 py-3 text-sm font-semibold text-bg">
          All writing
        </Link>
      </div>
    );
  }

  return (
    <div className="page-in relative min-h-screen bg-bg text-fg">
      <Navbar />

      <article className="relative overflow-hidden px-6 pt-16 pb-16">
        <div className="relative mx-auto max-w-3xl">
          {isAdmin && (
            <Link
              to={`/admin?edit=${slug}`}
              className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-accent/40 px-3 py-1.5 font-mono text-[13px] text-accent-glow transition-colors hover:bg-accent/10"
            >
              Edit this article
            </Link>
          )}
          <div
            className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted"
          >
            <time className="font-mono text-xs uppercase tracking-widest text-accent-glow">
              {formatDate(article.date)}
            </time>
            <span className="text-border">·</span>
            <span>{article.readingTime} min read</span>
          </div>
          <h1
            className="text-3xl font-bold leading-[1.05] tracking-tighter sm:text-5xl"
          >
            {article.title}
          </h1>
          <div
            className="mt-6 flex flex-wrap gap-2"
          >
            {article.tags.map((t) => (
              <span key={t} className="rounded-full border border-border bg-elevated px-3 py-1 text-xs text-muted">
                {t}
              </span>
            ))}
          </div>

          <div
            className="prose mt-12"
            dangerouslySetInnerHTML={{ __html: article.html }}
          />
        </div>
      </article>

      <section className="border-t border-border">
        <div className="mx-auto flex max-w-3xl flex-col gap-8 px-6 py-16 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-muted">Read next</p>
            <Link
              to={`/writing/${next.slug}/`}
              data-cursor="Open"
              className="group mt-3 flex items-center gap-3 font-display text-xl font-semibold tracking-tight transition-colors hover:text-accent-glow sm:text-2xl"
            >
              {next.title}
              <IconArrowUpRight size={22} className="transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </div>
          <Magnetic strength={0.4} className="shrink-0 self-start sm:self-auto">
            <Link
              to="/#contact"
              data-cursor="Say hi"
              className="inline-block whitespace-nowrap rounded-full bg-fg px-7 py-3.5 text-sm font-semibold text-bg transition-transform duration-200 active:scale-[0.97]"
            >
              Work with me
            </Link>
          </Magnetic>
        </div>
      </section>
    </div>
  );
}
