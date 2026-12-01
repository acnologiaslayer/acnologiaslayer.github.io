import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

/*
 * Light/dark theme. The inline script in index.html applies the saved or
 * system theme before first paint, so this hook only reads the result after
 * mount (SSR-safe: the server render never touches document or localStorage).
 */
export function useTheme() {
  // Server and first client render agree on "dark"; corrected in the effect.
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
  }, []);

  const toggle = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("theme", next);
      } catch {
        /* storage can be unavailable; the toggle still works for this visit */
      }
      return next;
    });
  }, []);

  return { theme, toggle };
}
