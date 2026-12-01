import { useState } from "react";
import { coreStack, skillGroups } from "../data";

export default function About() {
  const [open, setOpen] = useState(false);
  return (
    <section id="about" className="mx-auto max-w-container px-5 pt-24 sm:px-10 sm:pt-32">
      <h2 className="reveal font-wide text-[40px] font-black leading-[0.95] tracking-[-0.04em] sm:text-[64px]">About.</h2>
      <div className="mt-10 flex flex-wrap gap-x-16 gap-y-10">
        <p className="reveal min-w-0 flex-[999_1_520px] text-[19px] leading-[1.65]">
          Solution architect with over a decade of experience, from embedded hardware and back-end systems to
          enterprise architecture and AI platforms. I've led teams, defined architecture, and delivered products end
          to end for companies across Bangladesh, Singapore and the US.
        </p>
        <div className="min-w-0 flex-[1_1_360px]">
          <p className="mb-3 font-mono text-xs text-muted">Core stack</p>
          <ul className="flex flex-wrap gap-2">
            {coreStack.map((t) => (
              <li key={t} className="lift rounded-full border-[1.5px] border-fg px-3.5 py-2 text-[15px] font-semibold hover:border-accent">{t}</li>
            ))}
          </ul>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="toolbox"
            onClick={() => setOpen((o) => !o)}
            className="mt-4 min-h-11 font-mono text-[13px] text-accent-glow hover:text-accent"
          >
            {open ? "Hide the full toolbox −" : "Show the full toolbox +"}
          </button>
          {/* Always in the HTML for search engines; shown on demand. */}
          <dl id="toolbox" hidden={!open} className="anim-swap mt-2">
            {skillGroups.map((g) => (
              <div key={g.title} className="border-t border-border py-3">
                <dt className="font-mono text-xs text-muted">{g.title}</dt>
                <dd className="mt-1.5 text-[15px] leading-relaxed">{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
