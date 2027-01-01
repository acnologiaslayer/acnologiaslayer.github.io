import { useEffect, useState } from "react";
import { profile, stats, projects } from "../data";
import { articles } from "../content";
import { scrollToId } from "../scrollTo";

const roles = ["Solution Architecture", "Backend Systems", "AI & LLM Platforms", "Cloud & DevOps"];
const ROTATE_MS = 2800;

const jump = (e: React.MouseEvent, id: string) => {
  e.preventDefault();
  history.replaceState(null, "", `#${id}`);
  scrollToId(id);
};

export default function Hero() {
  const [role, setRole] = useState(0);
  const [paused, setPaused] = useState(false);

  // Rotate on its own; pause while hovered or focused, and while the tab is
  // hidden. Runs only on the client (effects never run during prerender).
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setRole((r) => (r + 1) % roles.length);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [paused, role]);
  // Counts come from the content itself so they never go stale.
  const shown = stats.map((s) =>
    s.href === "#work" ? { ...s, value: String(projects.length) } : s.href === "#writing" ? { ...s, value: String(articles.length) } : s,
  );

  return (
    <section id="top" className="mx-auto max-w-container px-5 pt-14 sm:px-10 sm:pt-16">
      {/* The name and title open the h1, so the page's main heading says who
          this is (what recruiters search for), not only the tagline. */}
      <h1>
      <span className="anim-fade block font-mono text-[13px] font-normal leading-relaxed tracking-normal text-muted">
        <span aria-hidden="true" className="pulse-dot mr-2.5 inline-block h-2.5 w-2.5 rounded-full bg-accent align-[-1px]" />
        {profile.displayName} · {profile.role} · Available for select projects
      </span>{" "}

      <span className="font-wide mt-5 block max-w-[1160px] text-[10vw] font-black leading-[0.92] tracking-[-0.045em] sm:text-[9vw] xl:text-[112px] xl:leading-[0.9]">
        <span className="anim-rise inline-block" style={{ ["--d" as string]: "80ms" }}>I</span>{" "}<span className="anim-rise inline-block" style={{ ["--d" as string]: "150ms" }}>turn</span>{" "}<span className="anim-rise inline-block" style={{ ["--d" as string]: "220ms" }}>complex</span>{" "}<span className="anim-rise inline-block" style={{ ["--d" as string]: "290ms" }}>requirements</span>{" "}<span className="anim-rise inline-block" style={{ ["--d" as string]: "360ms" }}>into</span>{" "}<span className="anim-rise inline-block sweep text-accent" style={{ ["--d" as string]: "430ms" }}>reliable</span>{" "}<span className="anim-rise inline-block" style={{ ["--d" as string]: "500ms" }}>software.</span>
      </span>
      </h1>

      <div className="anim-rise mt-12 flex flex-wrap items-end gap-x-16 gap-y-8" style={{ ["--d" as string]: "620ms" }}>
        <p className="min-w-0 max-w-[640px] flex-[999_1_520px] text-xl leading-normal sm:text-[22px]">{profile.tagline}</p>
        <div className="flex-[1_1_280px]">
          <p className="mb-2 font-mono text-[13px] text-muted">Focused on</p>
          {/* Screen readers get the full list once instead of a rotating announcement. */}
          <p className="sr-only">{roles.join(", ")}</p>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={() => setRole((r) => (r + 1) % roles.length)}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
            className="lift inline-flex min-h-12 min-w-[19.5rem] items-center justify-between gap-3 overflow-hidden rounded-full border-[1.5px] border-fg py-2.5 pl-4 pr-3 text-lg font-bold hover:border-accent"
          >
            <span key={role} className="anim-arc inline-block origin-bottom-left">{roles[role]}</span>
            <span className="flex items-center gap-1.5 font-mono text-[13px] text-accent-glow">
              {role + 1}/{roles.length}
              {/* The logo as a timer: the arc draws over the interval, then the dot pops. */}
              <svg key={`t${role}`} width="20" height="20" viewBox="0 0 48 48" fill="none" className={paused ? "timer-paused" : ""}>
                <path d="M 8 42 A 34 34 0 0 1 42 8" pathLength={1} className="timer-arc" stroke="currentColor" strokeOpacity="0.25" strokeWidth="8" strokeLinecap="round" />
                <path d="M 8 42 A 34 34 0 0 1 42 8" pathLength={1} className="timer-arc timer-arc-run" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
                <circle cx="42" cy="8" r="6" className="timer-dot" fill="#FF4F00" />
              </svg>
            </span>
          </button>
        </div>
      </div>

      <div className="anim-rise mt-9 flex flex-wrap gap-3" style={{ ["--d" as string]: "720ms" }}>
        <a href="#work" onClick={(e) => jump(e, "work")} className="lift rounded-full bg-fg px-6 py-4 font-bold text-bg hover:text-bg">
          View selected work
        </a>
        <a href="#contact" onClick={(e) => jump(e, "contact")} className="lift rounded-full border-[1.5px] border-fg px-6 py-4 font-bold hover:border-accent">
          Start a conversation
        </a>
      </div>

      <dl className="reveal mt-16 grid grid-cols-2 gap-6 border-t-[1.5px] border-fg pt-6 md:grid-cols-4">
        {shown.map((s) => (
          <div key={s.label} className="flex flex-col-reverse">
            <dt className="mt-1 font-mono text-xs text-muted">
              {s.href ? (
                <a href={s.href} onClick={(e) => jump(e, s.href!.slice(1))} className="hover:text-accent-glow">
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
