import { Link } from "react-router-dom";
import { articles } from "../content";
import { useSeo } from "../useSeo";
import { writingSeo } from "../seo";
import { IconArrowUpRight } from "../components/icons";
import Navbar from "../components/Navbar";

function formatDate(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export default function Writing() {
  useSeo(writingSeo());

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
            Architecture, backend engineering, and the reality of shipping AI. Published regularly.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-container px-6 pb-24">
        <ul
          className="divide-y divide-border border-t border-border"
        >
          {articles.map((a) => (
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
