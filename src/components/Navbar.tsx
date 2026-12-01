import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import ThemeToggle from "./ThemeToggle";
import { scrollToId } from "../scrollTo";

const links = [
  { label: "Work", href: "#work" },
  { label: "Services", href: "#services" },
  { label: "Experience", href: "#experience" },
  { label: "Writing", href: "/writing/" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onHome = pathname === "/";
  // A pending "scroll after navigating home" is replaced by any newer jump.
  const pending = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pending.current), []);

  const resolveHref = (href: string) => (href.startsWith("#") ? (onHome ? href : `/${href}`) : href);

  // In-page hash navigation, reliable with content-visibility sections.
  const onHashClick = (e: React.MouseEvent, href: string) => {
    const id = href.replace(/^#/, "");
    setOpen(false);
    e.preventDefault();
    window.clearTimeout(pending.current);
    if (onHome) {
      history.replaceState(null, "", `#${id}`);
      scrollToId(id);
    } else {
      navigate("/");
      pending.current = window.setTimeout(() => scrollToId(id), 400);
    }
  };

  const playGame = () => {
    setOpen(false);
    window.dispatchEvent(new Event("arcade:open"));
  };

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-bg/95">
      <nav aria-label="Main" className="mx-auto flex max-w-container items-center justify-between gap-4 px-5 py-4 sm:px-10">
        <Link to="/" aria-label="arcma, home" className="nav-logo flex items-center gap-2.5 text-fg hover:text-fg">
          <Logo size={32} animated />
          <span className="font-wide text-xl font-black tracking-tight">arcma</span>
        </Link>

        <div className="flex items-center gap-5">
          <ul className="hidden items-center gap-6 font-mono text-[13px] md:flex">
            {links.map((l) => (
              <li key={l.label}>
                {l.href.startsWith("/") ? (
                  <Link to={l.href} className="text-fg transition-colors hover:text-accent-glow">{l.label}</Link>
                ) : (
                  <a href={resolveHref(l.href)} onClick={(e) => onHashClick(e, l.href)} className="text-fg transition-colors hover:text-accent-glow">
                    {l.label}
                  </a>
                )}
              </li>
            ))}
            <li>
              <button type="button" onClick={playGame} className="text-fg transition-colors hover:text-accent-glow">
                Ship it
              </button>
            </li>
          </ul>
          <ThemeToggle />
          <a
            href={resolveHref("#contact")}
            onClick={(e) => onHashClick(e, "#contact")}
            className="lift hidden whitespace-nowrap rounded-full bg-accent px-5 py-3 text-[15px] font-bold text-[#0B0B0C] hover:text-[#0B0B0C] sm:inline-block"
          >
            Let's talk
          </a>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
            className="grid h-11 min-w-11 place-items-center rounded-full border-[1.5px] border-fg px-4 font-mono text-[13px] md:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </nav>

      {open && (
        <ul id="mobile-menu" className="mx-auto flex max-w-container flex-col border-t border-border px-5 pb-4 font-wide text-2xl font-black md:hidden">
          {[...links, { label: "Contact", href: "#contact" }].map((l, i) => (
            <li key={l.label} className="anim-rise border-b border-border" style={{ ["--d" as string]: `${i * 40}ms` }}>
              {l.href.startsWith("/") ? (
                <Link to={l.href} onClick={() => setOpen(false)} className="block py-4 text-fg">{l.label}</Link>
              ) : (
                <a href={resolveHref(l.href)} onClick={(e) => onHashClick(e, l.href)} className="block py-4 text-fg">{l.label}</a>
              )}
            </li>
          ))}
          <li className="border-b border-border">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(new Event("palette:open"));
              }}
              className="block w-full py-4 text-left"
            >
              Search &amp; commands
            </button>
          </li>
          <li>
            <button type="button" onClick={playGame} className="block w-full py-4 text-left">Ship it</button>
          </li>
        </ul>
      )}
    </header>
  );
}
