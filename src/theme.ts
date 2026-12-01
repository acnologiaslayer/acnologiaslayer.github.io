import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const THEME_COLOR: Record<Theme, string> = { dark: "#0B0B0C", light: "#FAFAF8" };
const EVENT = "arcma:theme";

/** Apply a theme to the document: html class and the browser chrome colour. */
export function applyTheme(t: Theme) {
  document.documentElement.classList.toggle("dark", t === "dark");
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_COLOR[t]);
}

const current = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");

/*
 * Light/dark theme. The inline script in index.html applies the saved or
 * system theme before first paint, so this hook only reads the result after
 * mount (SSR-safe: the server render never touches document or storage).
 * Changes are shared with other toggles in this tab and with other tabs.
 */
export function useTheme() {
  // Server and first client render agree on "dark"; corrected in the effect.
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(current());
    const onLocal = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    const onStorage = (e: StorageEvent) => {
      if (e.key !== "theme" || (e.newValue !== "light" && e.newValue !== "dark")) return;
      applyTheme(e.newValue);
      setTheme(e.newValue);
    };
    window.addEventListener(EVENT, onLocal);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(EVENT, onLocal);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggle = useCallback((origin?: { x: number; y: number }) => {
    const next: Theme = current() === "dark" ? "light" : "dark";
    const root = document.documentElement;
    if (origin) {
      root.style.setProperty("--tx", `${origin.x}px`);
      root.style.setProperty("--ty", `${origin.y}px`);
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !reduce) doc.startViewTransition(() => applyTheme(next));
    else applyTheme(next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      /* storage can be unavailable; the toggle still works for this visit */
    }
    window.dispatchEvent(new CustomEvent<Theme>(EVENT, { detail: next }));
  }, []);

  return { theme, toggle };
}
