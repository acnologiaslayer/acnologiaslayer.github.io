import { profile } from "../data";
import { scrollToId } from "../scrollTo";
import { useRef } from "react";
import Logo from "./Logo";

export default function Contact() {
  const taps = useRef<number[]>([]);
  const onMarkTap = () => {
    // performance.now() is monotonic, so clock changes can't keep stale taps.
    const now = performance.now();
    taps.current = [...taps.current.filter((t) => now - t < 1500), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      window.dispatchEvent(new Event("arcade:open"));
    }
  };

  const linkedin = profile.socials.find((s) => s.label === "LinkedIn")?.href;
  const github = profile.socials.find((s) => s.label === "GitHub")?.href;

  return (
    <>
      <section id="contact" className="mx-auto max-w-container px-5 pt-24 sm:px-10 sm:pt-32">
        <div className="border-t-[1.5px] border-fg pb-6 pt-14">
          <p className="flex items-center gap-2.5 font-mono text-[13px] text-muted">
            <span aria-hidden="true" className="pulse-dot h-2.5 w-2.5 rounded-full bg-accent" />
            Currently taking new projects
          </p>
          <h2 className="reveal font-wide mt-5 max-w-[1100px] text-[10vw] font-black leading-[0.92] tracking-[-0.045em] sm:text-[8vw] xl:text-[112px] xl:leading-[0.9]">
            Let's architect your next product <span className="text-accent">together.</span>
          </h2>
          <p className="mt-7 max-w-[560px] text-xl leading-normal">
            Tell me what you're building. I reply to every serious enquiry within 24 hours.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="lift break-all rounded-full bg-accent px-7 py-4 text-lg font-extrabold text-[#0B0B0C] hover:text-[#0B0B0C]"
            >
              {profile.email}
            </a>
            <a
              href="#work"
              onClick={(e) => {
                e.preventDefault();
                history.replaceState(null, "", "#work");
                scrollToId("work");
              }}
              className="lift rounded-full border-[1.5px] border-fg px-7 py-4 text-lg font-bold hover:border-accent"
            >
              See the work first
            </a>
          </div>
          <p className="mt-7 font-mono text-[13px] text-muted">
            <a href={`tel:${profile.phone}`} className="hover:text-accent-glow">{profile.phone}</a> · {profile.location}
          </p>
        </div>
      </section>

      <footer className="mx-auto flex max-w-container flex-wrap items-center justify-between gap-4 px-5 pb-10 pt-12 font-mono text-[13px] text-muted sm:px-10">
        <span className="flex items-center gap-2.5">
          {/* Easter egg: five quick taps on this mark launch the hidden game.
              Unlabelled on purpose; keyboard users have the Konami code. */}
          <span onClick={onMarkTap} className="inline-flex">
            <Logo size={22} />
          </span>© {new Date().getFullYear()} {profile.displayName}
        </span>
        <span className="flex flex-wrap gap-5">
          {linkedin && <a href={linkedin} target="_blank" rel="noreferrer" className="hover:text-accent-glow">LinkedIn</a>}
          {github && <a href={github} target="_blank" rel="noreferrer" className="hover:text-accent-glow">GitHub</a>}
          <a href={`mailto:${profile.email}`} className="hover:text-accent-glow">Email</a>
        </span>
      </footer>
    </>
  );
}
