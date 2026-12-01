import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

/*
 * Intro: the arc draws while the counter runs to 100, "arcma" rises in, the
 * dot pops and floods the screen orange, then the lockup flies into the
 * header and becomes the nav logo.
 *
 * Pure CSS timing (see "Preloader" in index.css). It only shows when the
 * inline script in index.html adds `pl-run` to <html>: every full page
 * load, motion allowed, JavaScript on. Without that class it is
 * display:none, so crawlers and no-JS visitors get the page straight away.
 * This component just removes itself once the animation is over.
 */
const DURATION_MS = 2350;

const DIGITS = "01234567890".split("").map((d, i) => <span key={i}>{d}</span>);

export default function Preloader() {
  const [gone, setGone] = useState(false);
  const { pathname } = useLocation();

  // Navigating into /admin mid-intro (e.g. "Edit this article") ends it at once.
  useEffect(() => {
    if (pathname.startsWith("/admin")) {
      document.documentElement.classList.remove("pl-run");
      setGone(true);
    }
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    if (!root.classList.contains("pl-run") || window.location.pathname.startsWith("/admin")) {
      root.classList.remove("pl-run");
      setGone(true);
      return;
    }
    const t = window.setTimeout(() => {
      root.classList.remove("pl-run");
      setGone(true);
    }, DURATION_MS);
    return () => window.clearTimeout(t);
  }, []);

  if (gone) return null;

  return (
    <div className="pl" aria-hidden="true">
      <div className="pl-panel">
        <p className="pl-meta">
          Mahir Musleh
          <br />
          Senior Solution Architect
        </p>
        {/* Odometer: digit strips moved with transform, so the count runs on
            the compositor in every browser, even while the page boots. */}
        <p className="pl-count font-wide">
          <span className="pl-d pl-d1"><span className="pl-strip">1</span></span>
          <span className="pl-d"><span className="pl-strip pl-tens">{DIGITS}</span></span>
          <span className="pl-d"><span className="pl-strip pl-ones">{DIGITS}</span></span>
        </p>
      </div>
      {/* Full-screen orange that takes over from the flood once it covers the
          screen, so the fade never shows the flood's moving edge. */}
      <span className="pl-fill" />
      <div className="pl-lock font-wide">
        <span className="pl-flood" />
        <svg width="32" height="32" viewBox="0 0 48 48" fill="none">
          <path className="pl-arc" d="M 8 42 A 34 34 0 0 1 42 8" pathLength={1} stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
          <circle className="pl-dot" cx="42" cy="8" r="6" fill="#FF4F00" />
        </svg>
        <span className="pl-word">
          {"arcma".split("").map((ch, i) => (
            <span key={i} className="pl-l" style={{ animationDelay: `${0.45 + i * 0.07}s` }}>
              {ch}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
