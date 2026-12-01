import { useState } from "react";
import { profile, stats, projects } from "../data";
import { articles } from "../content";
import { scrollToId } from "../scrollTo";

const roles = ["Solution Architecture", "Backend Systems", "AI & LLM Platforms", "Cloud & DevOps"];

const jump = (e: React.MouseEvent, id: string) => {
  e.preventDefault();
  history.replaceState(null, "", `#${id}`);
  scrollToId(id);
};

export default function Hero() {
  const [role, setRole] = useState(0);
  // Counts come from the content itself so they never go stale.
  const shown = stats.map((s) =>
    s.href === "#work" ? { ...s, value: String(projects.length) } : s.href === "#writing" ? { ...s, value: String(articles.length) } : s,
  );

  return (
    <section id="top" className="mx-auto max-w-container px-5 pt-14 sm:px-10 sm:pt-16">
      <p className="font-mono text-[13px] leading-relaxed text-muted">
        <span aria-hidden="true" className="mr-2.5 inline-block h-2.5 w-2.5 rounded-full bg-accent align-[-1px]" />
        {profile.displayName} · {profile.role} · Available for select projects
      </p>

      <h1 className="font-wide mt-5 max-w-[1160px] text-[10vw] font-black leading-[0.92] tracking-[-0.045em] sm:text-[9vw] xl:text-[112px] xl:leading-[0.9]">
        I turn complex requirements into <span className="text-accent">reliable</span> software.
      </h1>

      <div className="mt-12 flex flex-wrap items-end gap-x-16 gap-y-8">
        <p className="min-w-0 max-w-[640px] flex-[999_1_520px] text-xl leading-normal sm:text-[22px]">{profile.tagline}</p>
        <div className="flex-[1_1_280px]">
          <p className="mb-2 font-mono text-[13px] text-muted">Focused on</p>
          <button
            type="button"
            onClick={() => setRole((r) => (r + 1) % roles.length)}
            aria-label="Show the next focus area"
            className="inline-flex min-h-12 items-center gap-3 rounded-full border-[1.5px] border-fg px-4 py-2.5 text-lg font-bold transition-colors hover:border-accent"
          >
            <span aria-live="polite">{roles[role]}</span>
            <span aria-hidden="true" className="font-mono text-[13px] text-accent-glow">
              {role + 1}/{roles.length} ↻
            </span>
          </button>
        </div>
      </div>

      <div className="mt-9 flex flex-wrap gap-3">
        <a href="#work" onClick={(e) => jump(e, "work")} className="rounded-full bg-fg px-6 py-4 font-bold text-bg transition-transform hover:-translate-y-0.5 hover:text-bg">
          View selected work
        </a>
        <a href="#contact" onClick={(e) => jump(e, "contact")} className="rounded-full border-[1.5px] border-fg px-6 py-4 font-bold transition-colors hover:border-accent">
          Start a conversation
        </a>
      </div>

      <dl className="mt-16 grid grid-cols-2 gap-6 border-t-[1.5px] border-fg pt-6 md:grid-cols-4">
        {shown.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="mt-1 font-mono text-xs text-muted">
              {s.href ? (
                <a href={s.href} onClick={(e) => jump(e, s.href!.slice(1))} className="hover:text-accent">
                  {s.label} ↓
                </a>
              ) : (
                s.label
              )}
            </dt>
            <dd className="font-wide text-[44px] font-black leading-none tracking-[-0.04em] sm:text-[56px]">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
