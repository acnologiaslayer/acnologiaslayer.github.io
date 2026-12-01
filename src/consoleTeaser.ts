/*
 * A small styled console greeting for the curious who open devtools.
 * Architects and engineers poke around; this rewards them and nudges
 * them toward the site's hidden command palette + arcade.
 */
export function consoleTeaser() {
  if (typeof console === "undefined") return;
  const brand = "color:#FF4F00;font-weight:700;font-size:13px";
  const dim = "color:#8A8A94;font-size:12px";
  const accent = "color:#FF7A3D;font-weight:600;font-size:12px";
  try {
    console.log("%c✦ Mahir Musleh, Senior Solution Architect", brand);
    console.log("%cPoking around? Good instinct.", dim);
    console.log("%cPress %c⌘K / Ctrl+K%c for the command palette.", dim, accent, dim);
    console.log("%cOr the Konami code: %c↑↑↓↓←→←→ B A", dim, accent);
    console.log("%cBuilding something? Let's talk: arc.mahir@gmail.com", dim);
  } catch {
    /* noop */
  }
}
