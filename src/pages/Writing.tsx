import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { articles } from "../content";
import { useSeo } from "../useSeo";
import { writingSeo } from "../seo";
import { IconArrowUpRight } from "../components/icons";
import Navbar from "../components/Navbar";

function formatDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

type Filter = "all" | "articles" | "guides";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "articles", label: "Articles" },
  { id: "guides", label: "Guides" },
];
const isGuide = (tags: string[]) => tags.some((t) => t.toLowerCase() === "guide");

export default function Writing() {
  useSeo(writingSeo());
  const location = useLocation();
  const navigate = useNavigate();

  // The prerendered page shows everything; the ?type= filter applies after
  // hydration so server and client markup match.
  const [filter, setFilter] = useState<Filter>("all");
  useEffect(() => {
    const t = new URLSearchParams(location.search).get("type");
    setFilter(t === "articles" || t === "guides" ? t : "all");
  }, [location.search]);

  const choose = (f: Filter) =>
    navigate({ search: f === "all" ? "" : `?type=${f}` }, { replace: true, preventScrollReset: true });
  const shown = articles.filter((a) =>
    filter === "all" ? true : filter === "guides" ? isGuide(a.tags) : !isGuide(a.tags),
  );
  const guideCount = articles.filter((a) => isGuide(a.tags)).length;

  return (
    <div className="page-in relative min-h-screen bg-bg text-fg">
      <Navbar />

      <section className="relative overflow-hidden px-6 pt-16 pb-10">
        <div className="relative mx-auto max-w-container">
          <p
            className="mb-3 flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-accent-glow"
          >
            <span className="h-px w-8 bg-accent" /> Writing
          </p>
          <h1
            className="max-w-3xl text-4xl font-bold tracking-tighter sm:text-6xl"
          >
            Notes on building software.
          </h1>
          <p
            className="mt-5 max-w-xl text-muted"
          >
            Architecture, backend engineering and the reality of shipping AI, plus hands-on guides for AI builds and Linux setups. New articles every Tuesday, guides every Sunday.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-container px-6 pb-24">
        <div role="group" aria-label="Filter writing" className="mb-6 flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const count =
              f.id === "all" ? articles.length : f.id === "guides" ? guideCount : articles.length - guideCount;
            const on = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={on}
                onClick={() => choose(f.id)}
                className={`rounded-full border px-4 py-2 font-mono text-[13px] transition-colors ${
                  on ? "border-fg bg-fg text-bg" : "border-border text-muted hover:border-fg hover:text-fg"
                }`}
              >
                {f.label} <span className={on ? "opacity-70" : "opacity-60"}>{count}</span>
              </button>
            );
          })}
        </div>
        {shown.length === 0 ? (
          <p className="border-t border-border py-10 text-muted">The first guide lands on Sunday.</p>
        ) : null}
        <ul
          className="divide-y divide-border border-t border-border"
        >
          {shown.map((a) => (
            <li key={a.slug}>
              <Link
                to={`/writing/${a.slug}/`}
                data-cursor="Read"
                className="group flex flex-col gap-3 py-8 transition-colors sm:flex-row sm:items-baseline sm:gap-10"
              >
                <div className="shrink-0 sm:w-40">
                  <time className="font-mono text-xs text-muted">{formatDate(a.date)}</time>
                  <p className="mt-1 text-xs text-border">{a.readingTime} min read</p>
                </div>
                <div className="flex-1">
                  <h2 className="flex items-start gap-2 font-display text-xl font-semibold tracking-tight transition-colors group-hover:text-accent-glow sm:text-2xl">
                    {a.title}
                    <IconArrowUpRight
                      size={18}
                      className="mt-1 shrink-0 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                    />
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{a.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {a.tags.map((t) => (
                      <span key={t} className="rounded-full border border-border bg-elevated px-2.5 py-0.5 text-xs text-muted">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
