import { useState } from "react";
import { Link } from "react-router-dom";
import { work, isPrivateWork } from "../data";
import { casePath } from "../seo";

export default function Work() {
  const [sel, setSel] = useState(0);
  const cur = work[sel];
  const key = (w: (typeof work)[number]) => (isPrivateWork(w) ? w.id : w.slug);

  return (
    <section id="work" className="mx-auto max-w-container px-5 pt-24 sm:px-10 sm:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="reveal font-wide max-w-[760px] text-[40px] font-black leading-[0.95] tracking-[-0.04em] sm:text-[64px]">
          Things I've architected and shipped.
        </h2>
        <p className="max-w-[360px] leading-relaxed text-muted">
          A selection of recent work. Each one blends system design, careful engineering and reliable delivery.
        </p>
      </div>

      <div className="mt-11 flex flex-wrap items-start gap-x-14 gap-y-8">
        <ol className="min-w-0 flex-[1_1_380px] border-t-[1.5px] border-fg">
          {work.map((p, i) => {
            const on = i === sel;
            return (
              <li key={key(p)} className="reveal flex items-center gap-3 border-b border-border">
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSel(i)}
                  className="flex min-h-16 flex-1 items-baseline gap-4 py-4 text-left transition-[padding] duration-300 hover:pl-2"
                >
                  <span className={`font-mono text-[13px] ${on ? "text-accent-glow" : "text-muted"}`}>0{i + 1}</span>
                  <span className={`text-[22px] leading-tight tracking-[-0.015em] ${on ? "font-semiwide font-black text-fg" : "font-semibold text-muted"}`}>
                    {p.title.split(" — ")[0]}
                  </span>
                </button>
                {isPrivateWork(p) ? (
                  <span className="px-2 py-3 font-mono text-[11px] uppercase tracking-wider text-muted">Private</span>
                ) : (
                  <Link to={casePath(p.slug)} aria-label={`${p.title} case study`} className="px-2 py-3 font-mono text-[13px] text-muted hover:text-accent-glow">
                    <span className="nudge">→</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ol>

        <article key={key(cur)} className="anim-swap flex min-w-0 flex-[999_1_460px] flex-col gap-3.5 rounded-[20px] bg-surface p-7 sm:p-8" aria-live="polite">
          <p className="font-mono text-[13px] text-accent-glow">{cur.category}</p>
          <h3 className="font-semiwide text-3xl font-black leading-[1.05] tracking-[-0.03em] sm:text-4xl">{cur.title}</h3>
          <p className="text-lg leading-relaxed">{cur.description}</p>
          <ul className="flex flex-wrap gap-2">
            {cur.tags.map((t) => (
              <li key={t} className="rounded-full border border-border px-3 py-1.5 font-mono text-xs">{t}</li>
            ))}
          </ul>
          {isPrivateWork(cur) ? (
            <p className="mt-1.5 inline-flex items-center gap-2 self-start rounded-full border border-border px-4 py-3 font-mono text-[13px] text-muted">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              {cur.status}
            </p>
          ) : (
            <Link
              to={casePath(cur.slug)}
              className="lift mt-1.5 self-start rounded-full bg-accent px-5 py-3.5 font-bold text-[#0B0B0C] hover:text-[#0B0B0C]"
            >
              View case study <span className="nudge">→</span>
            </Link>
          )}
        </article>
      </div>
    </section>
  );
}
