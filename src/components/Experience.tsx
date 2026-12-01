import { useState } from "react";
import { Link } from "react-router-dom";
import { experience, impact, projects } from "../data";
import { casePath } from "../seo";

export default function Experience() {
  const [open, setOpen] = useState(0);
  const rows = impact
    .map((i) => ({ ...i, job: experience.find((e) => e.company === i.company), project: projects.find((p) => p.slug === i.caseSlug) }))
    .filter((r) => r.job);

  return (
    <section id="experience" className="mx-auto max-w-container px-5 pt-24 sm:px-10 sm:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="reveal font-wide text-[40px] font-black leading-[0.95] tracking-[-0.04em] sm:text-[64px]">Where I've made an impact.</h2>
        <p className="max-w-[360px] leading-relaxed text-muted">A selection of the roles where I led architecture, teams and delivery.</p>
      </div>

      <div className="mt-10 border-t-[1.5px] border-fg">
        {rows.map((r, k) => {
          const on = k === open;
          const job = r.job!;
          const id = `impact-${k}`;
          return (
            <div key={r.label} className="reveal border-b border-border">
              <button
                type="button"
                aria-expanded={on}
                aria-controls={id}
                onClick={() => setOpen(on ? -1 : k)}
                className="flex min-h-[72px] w-full items-center gap-5 py-4 text-left"
              >
                <span className={`font-semiwide text-2xl font-black leading-tight tracking-[-0.025em] sm:text-[30px] ${on ? "text-accent" : "text-fg"}`}>
                  {r.label}
                </span>
                <span className="ml-auto hidden text-right font-mono text-[13px] text-muted sm:inline">{job.company}</span>
                <span
                  aria-hidden="true"
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-mono text-lg transition-transform duration-300 ${on ? "rotate-180 bg-accent text-[#0B0B0C]" : "border-[1.5px] border-fg"}`}
                >
                  {on ? "−" : "+"}
                </span>
              </button>
              {/* Always in the HTML for search engines; shown when open. */}
              <div id={id} hidden={!on} className="anim-swap pb-8">
                <div className="flex flex-wrap gap-x-14 gap-y-4">
                  <p className="min-w-0 flex-[999_1_460px] text-xl font-semibold leading-snug sm:text-[22px]">{job.points[0]}</p>
                  <div className="min-w-0 flex-[1_1_300px]">
                    {job.points.length > 1 && (
                      <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-muted">
                        {job.points.slice(1).map((pt) => (
                          <li key={pt}>{pt}</li>
                        ))}
                      </ul>
                    )}
                    <p className="mt-3.5 font-mono text-xs text-muted">
                      {job.role} · {job.company}
                    </p>
                    {r.project && (
                      <Link to={casePath(r.project.slug)} className="mt-2.5 inline-block font-bold text-accent-glow hover:text-accent">
                        Case study: {r.project.title} <span className="nudge">→</span>
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
