import { Link } from "react-router";
import { person } from "../content";
import { PageFoot } from "./front";

/** A page in the front page's own colours that rises over it: Stack, How I work and the 404. */
export function DarkPage({ title, at, children }: { title: string; at?: "/stack"; children: React.ReactNode }) {
  return (
    <main className="stack-page" id="main" tabIndex={-1}>
      <div className="stack-bar">
        <Link to="/">{person.name}</Link>
        <div className="stack-actions">
          <nav className="corner tr" aria-label="Main">
            <Link to="/#projects">Projects</Link>
            <Link to="/stack" aria-current={at === "/stack" ? "page" : undefined}>Stack</Link>
            <Link to="/#contact">Contact</Link>
          </nav>
          {/* back to where the front page was left */}
          <Link className="stack-close" to="/" state={{ stay: true }}>Close</Link>
        </div>
      </div>
      <div className="stack-body">
        <h1 className="stack-title" aria-label={title}>
          {title.split(" ").map((word, w, words) => <span key={w} className="word" aria-hidden="true">{[...word].map((c, i) => <span key={i} style={{ "--j": words.slice(0, w).join("").length + i } as React.CSSProperties}>{c}</span>)}{w < words.length - 1 && " "}</span>)}
        </h1>
        {children}
        <PageFoot />
      </div>
    </main>
  );
}
