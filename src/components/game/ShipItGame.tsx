import { useCallback, useEffect, useRef, useState } from "react";

/*
 * Ship it: the arcma easter egg.
 *
 * One button. Hold to charge, release to launch the orange dot along an arc
 * (the logo, drawn as the trail). Land it on the target to deploy. Targets
 * move further away and get narrower; from the fourth deploy there is wind.
 * Three misses (rollbacks) end the run. Colours come from the site theme.
 */

const HS_KEY = "arcma:shipit:best";
const LIVES = 3;
// Logical playfield, scaled to fit the container. Phones get a taller,
// narrower field so the dot and target stay big enough to play.
const WIDE = { W: 960, H: 440, G: 900, MAX_V: 1080 };
const TALL = { W: 480, H: 560, G: 760, MAX_V: 820 };
let W = WIDE.W;
let H = WIDE.H;
let G = WIDE.G;
let MAX_V = WIDE.MAX_V;
let GROUND = H - 56;
const PAD_X = 56;
const ANGLE = (55 * Math.PI) / 180;
function applyField(small: boolean) {
  const f = small ? TALL : WIDE;
  W = f.W; H = f.H; G = f.G; MAX_V = f.MAX_V; GROUND = H - 56;
}

type Phase = "ready" | "charging" | "flying" | "result" | "over";
type Pt = { x: number; y: number };

function themeColors() {
  const cs = getComputedStyle(document.documentElement);
  const rgb = (n: string) => `rgb(${cs.getPropertyValue(`--c-${n}`).trim().split(/\s+/).join(",")})`;
  return { bg: rgb("bg"), fg: rgb("fg"), muted: rgb("muted"), border: rgb("border"), surface: rgb("surface"), accent: "#FF4F00" };
}

function newTarget(level: number) {
  const width = Math.max(40, Math.round((W / 960) * 40 + 90 - level * 8));
  const minX = W * 0.36 + Math.min(level * 16, W * 0.16);
  const x = minX + Math.random() * (W - 60 - width - minX);
  const wind = level >= 3 ? (Math.random() * 2 - 1) * Math.min(60 + level * 14, 220) : 0;
  return { x, width, wind };
}

export default function ShipItGame({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [small] = useState(() => typeof window !== "undefined" && window.innerWidth < 640);
  applyField(small);
  const [phase, setPhase] = useState<Phase>("ready");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [best, setBest] = useState(0);
  const [message, setMessage] = useState("Hold to charge. Release to ship.");

  // Mutable game state for the animation loop.
  const g = useRef({
    phase: "ready" as Phase,
    charge: 0,
    chargeDir: 1,
    pos: { x: PAD_X, y: GROUND } as Pt,
    vel: { x: 0, y: 0 },
    trail: [] as Pt[],
    lastTrail: [] as Pt[],
    target: newTarget(0),
    level: 0,
    score: 0,
    lives: LIVES,
    resultAt: 0,
    hit: false,
  });

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(HS_KEY)) || 0);
    } catch {
      /* storage unavailable */
    }
  }, []);

  const setP = (p: Phase) => {
    g.current.phase = p;
    setPhase(p);
  };

  const press = useCallback(() => {
    const s = g.current;
    if (s.phase === "over") {
      Object.assign(s, { level: 0, score: 0, lives: LIVES, target: newTarget(0), lastTrail: [] });
      setScore(0);
      setLives(LIVES);
      setMessage("Hold to charge. Release to ship.");
      setP("ready");
      return;
    }
    if (s.phase !== "ready") return;
    s.charge = 0;
    s.chargeDir = 1;
    setP("charging");
  }, []);

  const release = useCallback(() => {
    const s = g.current;
    if (s.phase !== "charging") return;
    const v = 220 + s.charge * (MAX_V - 220);
    s.pos = { x: PAD_X, y: GROUND };
    s.vel = { x: Math.cos(ANGLE) * v, y: -Math.sin(ANGLE) * v };
    s.trail = [{ ...s.pos }];
    setMessage("In flight…");
    setP("flying");
  }, []);

  // Keyboard: Space/Enter to charge and release, Escape to close.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if ((e.key === " " || e.key === "Enter") && !e.repeat) {
        e.preventDefault();
        press();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        release();
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [onClose, press, release]);

  // Animation loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);

    let raf = 0;
    let last = performance.now();

    const finish = (hit: boolean, now: number) => {
      const s = g.current;
      s.hit = hit;
      s.lastTrail = s.trail.slice();
      s.resultAt = now;
      if (hit) {
        s.score += 1;
        s.level += 1;
        setScore(s.score);
        setMessage(s.score % 5 === 0 ? `Deployed. ${s.score} in a row, nice.` : "Deployed.");
        let prevBest = 0;
        try {
          prevBest = Number(localStorage.getItem(HS_KEY)) || 0;
        } catch {
          /* storage unavailable */
        }
        if (s.score > prevBest) {
          try {
            localStorage.setItem(HS_KEY, String(s.score));
          } catch {
            /* noop */
          }
          setBest(s.score);
        }
      } else {
        s.lives -= 1;
        setLives(s.lives);
        setMessage(s.lives > 0 ? "Rolled back. Try again." : `Out of rollbacks. ${s.score} deployed.`);
      }
      setP(s.lives > 0 ? "result" : "over");
    };

    const tick = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const s = g.current;
      const c = themeColors();

      if (s.phase === "charging") {
        s.charge += s.chargeDir * dt * 0.9;
        if (s.charge >= 1) { s.charge = 1; s.chargeDir = -1; }
        if (s.charge <= 0) { s.charge = 0; s.chargeDir = 1; }
      } else if (s.phase === "flying") {
        s.vel.y += G * dt;
        s.vel.x += s.target.wind * dt;
        s.pos = { x: s.pos.x + s.vel.x * dt, y: s.pos.y + s.vel.y * dt };
        s.trail.push({ ...s.pos });
        if (s.pos.y >= GROUND && s.vel.y > 0) {
          s.pos.y = GROUND;
          finish(s.pos.x >= s.target.x && s.pos.x <= s.target.x + s.target.width, now);
        } else if (s.pos.x > W + 40 || s.pos.x < -40) {
          finish(false, now);
        }
      } else if (s.phase === "result" && now - s.resultAt > 900) {
        if (s.hit) s.target = newTarget(s.level);
        s.pos = { x: PAD_X, y: GROUND };
        setMessage(s.target.wind ? "Wind on the line. Hold to charge." : "Hold to charge. Release to ship.");
        setP("ready");
      }

      // ---- draw ----
      ctx.fillStyle = c.bg;
      ctx.fillRect(0, 0, W, H);

      // ground line
      ctx.strokeStyle = c.fg;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, GROUND + 1);
      ctx.lineTo(W - 24, GROUND + 1);
      ctx.stroke();

      // target
      const t = s.target;
      ctx.fillStyle = c.fg;
      ctx.fillRect(t.x, GROUND - 6, t.width, 7);
      ctx.fillStyle = c.muted;
      ctx.font = "500 12px 'Geist Mono Variable', ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("prod", t.x + t.width / 2, GROUND + 26);

      // wind indicator
      if (t.wind) {
        const dir = Math.sign(t.wind);
        const len = 18 + Math.abs(t.wind) / 6;
        ctx.strokeStyle = c.muted;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W / 2 - (dir * len) / 2, 40);
        ctx.lineTo(W / 2 + (dir * len) / 2, 40);
        ctx.lineTo(W / 2 + (dir * len) / 2 - dir * 8, 34);
        ctx.moveTo(W / 2 + (dir * len) / 2, 40);
        ctx.lineTo(W / 2 + (dir * len) / 2 - dir * 8, 46);
        ctx.stroke();
        ctx.fillStyle = c.muted;
        ctx.fillText("wind", W / 2, 66);
      }

      // previous attempt, faint
      const drawTrail = (pts: Pt[], color: string, width: number) => {
        if (pts.length < 2) return;
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (const p of pts) ctx.lineTo(p.x, p.y);
        ctx.stroke();
      };
      if (s.phase === "ready" || s.phase === "charging") drawTrail(s.lastTrail, c.border, 4);
      // the arc: the logo, drawn live
      if (s.phase === "flying" || s.phase === "result" || s.phase === "over") drawTrail(s.trail, c.fg, 9);

      // launch pad
      ctx.fillStyle = c.muted;
      ctx.fillRect(PAD_X - 18, GROUND - 2, 36, 3);

      // charge meter: an arc around the pad
      if (s.phase === "charging") {
        ctx.strokeStyle = c.border;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(PAD_X, GROUND, 34, Math.PI, 1.5 * Math.PI);
        ctx.stroke();
        ctx.strokeStyle = c.accent;
        ctx.beginPath();
        ctx.arc(PAD_X, GROUND, 34, Math.PI, Math.PI + s.charge * 0.5 * Math.PI);
        ctx.stroke();
      }

      // the dot
      const dot = s.phase === "ready" || s.phase === "charging" ? { x: PAD_X, y: GROUND - 9 } : { x: s.pos.x, y: Math.min(s.pos.y, GROUND) - 9 };
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 9, 0, Math.PI * 2);
      ctx.fill();

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ship it, a hidden game"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-bg/95 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[1000px] rounded-[20px] border border-border bg-surface p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-3">
            <h2 className="font-wide text-2xl font-black tracking-[-0.03em] sm:text-3xl">
              Ship <span className="text-accent">it.</span>
            </h2>
            <span className="font-mono text-xs text-muted">a hidden arcma game</span>
          </div>
          <div className="flex items-center gap-4 font-mono text-[13px]">
            <span>
              deployed <b className="text-accent-glow">{score}</b>
            </span>
            <span className="text-muted">best {best}</span>
            <span aria-label={`${lives} rollbacks left`} className="flex gap-1">
              {Array.from({ length: LIVES }, (_, i) => (
                <span key={i} className={`h-2.5 w-2.5 rounded-full ${i < lives ? "bg-accent" : "bg-border"}`} />
              ))}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close the game"
              className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-fg text-lg hover:border-accent"
            >
              ×
            </button>
          </div>
        </div>

        <canvas
          ref={canvasRef}
          aria-label="Game area. Hold the space bar or press and hold to charge, release to launch."
          className={`mt-4 block w-full touch-none select-none rounded-xl border border-border ${small ? "aspect-[480/560]" : "aspect-[960/440]"}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            press();
          }}
          onPointerUp={release}
          onPointerCancel={release}
        />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p aria-live="polite" className="text-[15px] font-semibold">{message}</p>
          <p className="font-mono text-xs text-muted">
            {phase === "over" ? "Tap or press space to start again" : "Hold space, or press and hold the game · Esc to close"}
          </p>
        </div>
      </div>
    </div>
  );
}
