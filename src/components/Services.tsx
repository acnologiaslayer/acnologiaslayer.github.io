import { services, process } from "../data";

export default function Services() {
  return (
    <section id="services" className="mx-auto max-w-container px-5 pt-24 sm:px-10 sm:pt-32">
      <h2 className="reveal font-wide text-[40px] font-black leading-[0.95] tracking-[-0.04em] sm:text-[64px]">What I do.</h2>

      <div className="mt-11 border-t-[1.5px] border-fg">
        {services.map((s) => (
          <div key={s.no} className="reveal flex flex-wrap gap-x-12 gap-y-3 border-b border-border py-7">
            <span className="flex-[0_0_60px] pt-2 font-mono text-[13px] text-accent-glow">{s.no}</span>
            <h3 className="font-semiwide flex-[1_1_320px] text-[26px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[30px]">{s.title}</h3>
            <div className="min-w-0 flex-[999_1_380px]">
              <p className="text-[17px] leading-relaxed">{s.body}</p>
              <p className="mt-3 font-mono text-xs text-muted">{s.deliverables.join(" · ")}</p>
            </div>
          </div>
        ))}
      </div>

      <p className="mt-16 font-mono text-[13px] text-muted">How we'll work together</p>
      <ol className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {process.map((p) => (
          <li key={p.step} className="reveal lift rounded-2xl bg-surface p-6">
            <p className="font-wide text-[40px] font-black leading-none tracking-[-0.04em] text-accent">{p.step}</p>
            <p className="mt-3 text-xl font-extrabold">{p.title}</p>
            <p className="mt-1.5 text-[15px] leading-normal text-muted">{p.body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
