import { Link } from "react-router-dom";
import { articles } from "../content";
import { articlePath, writingPath } from "../seo";

export default function LatestWriting() {
  const latest = articles.slice(0, 3);
  if (latest.length === 0) return null;

  return (
    <section id="writing" className="mx-auto max-w-container px-5 pt-24 sm:px-10 sm:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="reveal font-wide text-[40px] font-black leading-[0.95] tracking-[-0.04em] sm:text-[64px]">Notes on building software.</h2>
        <Link to={writingPath()} className="font-mono text-[13px] text-fg hover:text-accent-glow">
          All articles <span className="nudge">→</span>
        </Link>
      </div>
      <ul className="mt-10 border-t-[1.5px] border-fg">
        {latest.map((a) => (
          <li key={a.slug} className="reveal border-b border-border">
            <Link to={articlePath(a.slug)} className="flex flex-wrap items-baseline gap-x-10 gap-y-1.5 py-6 text-fg transition-[padding,color] duration-300 hover:pl-2 hover:text-accent-glow">
              <span className="font-semiwide min-w-0 flex-[999_1_420px] text-[22px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[26px]">
                {a.title}
              </span>
              <span className="flex-none font-mono text-[13px] text-muted">
                {a.tags[0] ?? "Article"} · {a.date}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
