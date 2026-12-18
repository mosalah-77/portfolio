import { memo, useLayoutEffect, useRef, useState, useEffect } from "react";
import { Link } from "react-router";
import { award, closing, newTab, person, pictures, projects, type Project } from "../content";
import { createStage, type Stage } from "../stage/stage";
import { sceneStyle, sheetStyle, themes, type ProjectId } from "../themes";
import { AgentCopy } from "./agent";

// The front page: the name and the list, a scene for each project, the sheets that stand in a stack and then go to
// their scenes, and the closing section. stage.ts moves all of it. Without it this is a page of links that still works.

const vars = (v: Record<string, string | number>) => v as React.CSSProperties;

function Nav({ label = "Main" }) {
  return (
    <nav className="corner tr" aria-label={label}>
      <Link to="/#projects" data-go="0">Projects</Link>
      <Link to="/stack">Stack</Link>
      <Link to="/#contact" data-go="contact">Contact</Link>
    </nav>
  );
}

export const Contacts = () => (
  <>
    <a href={`mailto:${person.email}`}>Email</a>
    <a href={person.linkedin} {...newTab}>LinkedIn</a>
    <a href={person.github} {...newTab}>GitHub</a>
  </>
);

/** Whose site this is and how to reach him, for anyone who lands on a page other than the front one. */
export const PageFoot = () => <footer className="page-foot"><span>{person.name}</span><div><Contacts /></div></footer>;

export const Spec = ({ facts }: { facts: [string, string][] }) => (
  <dl className="spec">{facts.map(([k, v]) => [<dt key={k}>{k}</dt>, <dd key={`${k}-`}>{v}</dd>])}</dl>
);

/** A small drawn mark for each project in the list. */
const marks: Record<ProjectId, React.ReactNode> = {
  fitter: <svg viewBox="0 0 24 24"><rect width="24" height="24" rx="2" fill="#1e557a" /><path d="M5 12.5l7-3.5 7 3.5-7 3.5zM5 12.5v2.6l7 3.5 7-3.5v-2.6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>,
  samepage: <svg viewBox="0 0 26 26"><path d="M5 2h16a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H11l-6 5v-5a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4z" fill="#2450c4" /><rect x="6.5" y="7.5" width="13" height="2.6" rx="1.3" fill="#fff" /><rect x="6.5" y="12.2" width="8" height="2.6" rx="1.3" fill="#8fd0ff" /></svg>,
  oriel: <svg viewBox="0 0 24 24"><rect width="24" height="24" rx="2" fill="#f3f0e8" /><text x="12" y="18.6" textAnchor="middle" fontFamily="Bodoni Moda, serif" fontSize="18" fill="#252820">O</text></svg>,
  fixcity: <svg viewBox="0 0 24 24"><rect width="24" height="24" rx="2" fill="#16293d" /><path d="M12 4.6a5.4 5.4 0 0 1 5.4 5.4c0 3.9-5.4 9.4-5.4 9.4S6.6 13.9 6.6 10A5.4 5.4 0 0 1 12 4.6z" fill="#d6b25e" /><path d="M10.9 7.4h1.9v1.9h1.7v1.8h-1.7v2.3h-1.9z" fill="#16293d" /></svg>,
  honeypot: <svg viewBox="0 0 24 24"><rect width="24" height="24" rx="2" fill="#0b0e17" /><path d="M6.5 8.2l4 3.8-4 3.8" fill="none" stroke="#4fe3f2" strokeWidth="1.8" /><path d="M12.5 16.4h5" stroke="#ff5c93" strokeWidth="1.8" /></svg>,
};

function Home() {
  return (
    <section className="scene home" aria-label={person.name}>
      <canvas className="backdrop" aria-hidden="true" />
      <Nav />
      <p className="intro">{person.intro}</p>
      <ul className="index">
        {projects.map((p, i) => (
          <li key={p.id}>
            <Link to={`/#${p.slug}`} data-go={i} style={vars({ "--tint": themes[p.id].tint })}>
              <i className="mark" aria-hidden="true">{marks[p.id]}</i>
              {p.name}
              <span>{p.kindShort ? <><span className="long">{p.kind}</span><span className="brief">{p.kindShort}</span></> : p.kind}</span>
              <b aria-hidden="true">Go to project →</b>
            </Link>
          </li>
        ))}
      </ul>
      <p className="picked-line" aria-hidden="true" />
      <div className="home-links"><Contacts /></div>
      <div className="corner bl home-foot">
        <button type="button" className="tour-start"><i aria-hidden="true" />Play the 60-second tour</button>
        <span>Or scroll, or use the arrow keys</span>
      </div>
      <svg className="leaders" aria-hidden="true">
        {projects.map((p) => <g key={p.id}><path pathLength="1" stroke={themes[p.id].tint} /><rect width="7" height="7" fill={themes[p.id].tint} /></g>)}
      </svg>
    </section>
  );
}

function Scene({ project: p, i }: { project: Project; i: number }) {
  return (
    <section id={p.slug} className={`scene is-${p.id}`} aria-label={p.name} style={{ ...sceneStyle(p.id), zIndex: 2 * i + 2 }}>
      <canvas className="backdrop" aria-hidden="true" />
      <div className="corner tl" aria-hidden="true">{person.name}</div>
      <Nav />
      <p className="corner bl">Scroll, or use the arrow keys</p>
      <p className="corner br"><b>{i + 1}</b> / {projects.length}</p>
      <nav className="rail" aria-label="Projects">
        {projects.map((q, k) => <Link key={q.id} to={`/#${q.slug}`} data-go={k} aria-label={`Go to ${q.name}`}><i><b /></i></Link>)}
      </nav>
      <div className="words">
        <h2 className="title" aria-label={p.name}>{p.lines.map((line) => <span key={line} className="title-line"><span>{line}</span> </span>)}</h2>
        {p.id === "fitter" && <div className="award"><b>Winner</b><strong>{award.short}</strong><span>{award.event}</span></div>}
        <p className="desc">{p.line}</p>
        <Spec facts={p.facts} />
        <Link className="open-btn" to={`/${p.slug}`} data-open={i}>Open project<span className="sr">, {p.name}</span><span className="arrow" aria-hidden="true">→</span></Link>
      </div>
    </section>
  );
}

const Clip = ({ id }: { id: ProjectId }) => <video data-src={`/media/${id}-loop.mp4`} muted loop playsInline preload="none" tabIndex={-1} />;
const covers = { samepage: pictures.samepage, oriel: pictures.living, honeypot: pictures.dashboard };

/**
 * What is on a project's sheet: a picture of the project with its clip over it, or the agent's own screen running small.
 * On a phone the agent has a picture and a recording too: its whole desktop screen took about 100 MB of layers there.
 */
function Shot({ id }: { id: ProjectId }) {
  if (id === "fitter") return <div className="shot agent-shot"><div className="mini"><div className="agent-head"><AgentCopy /><div className="fit" /></div></div><img src="/img/fitter-sheet-1108.webp" width={1108} height={693} loading="lazy" alt="" /><Clip id={id} /></div>;
  if (id === "fixcity")
    return (
      <div className="shot">
        <div className="trio">
          <span><img {...pictures.roles} alt="" /></span>
          <span><img {...pictures.phone} sizes="20vw" alt="" /><Clip id={id} /></span>
          <span><img {...pictures.arabic} alt="" /></span>
        </div>
      </div>
    );
  return <div className="shot"><img {...covers[id]} sizes="(max-width: 800px) 84vw, 50vw" alt="" />{id !== "honeypot" && <Clip id={id} />}{id === "honeypot" && <span className="typed" />}</div>;
}

const kinds: Partial<Record<ProjectId, string>> = { samepage: "framed", oriel: "framed", honeypot: "outlined" };
/** The sheets repeat the links in the list and the scenes, so they are for the pointer only. */
function Sheet({ project: p, i }: { project: Project; i: number }) {
  return (
    <div className="card-layer" aria-hidden="true">
      <Link className={`card ${kinds[p.id] ?? ""}`} to={`/${p.slug}`} data-open={i} tabIndex={-1} draggable={false} style={sheetStyle(p.id, projects[i - 1]?.id)}>
        <Shot id={p.id} />
        {["r", "b", "l", "t"].map((side) => <i key={side} className={`edge ${side}`} />)}
      </Link>
    </div>
  );
}

const Tour = () => (
  <div className="tour" inert role="group" aria-label="Tour">
    <div className="tour-marks" aria-hidden="true">{projects.map((p) => <i key={p.id}><b /></i>)}</div>
    <p className="tour-line" aria-live="polite" />
    <div><button type="button">Pause</button><button type="button">Stop</button></div>
  </div>
);

function Clock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const tick = () => setNow(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Cairo", hour: "2-digit", minute: "2-digit" }).format(new Date()));
    tick();
    const timer = setInterval(tick, 30000);
    return () => clearInterval(timer);
  }, []);
  return <time>Cairo{now && `, ${now}`}</time>;
}

const Closing = () => (
  <section className="closing" id="contact" aria-label="Contact">
    <div className="closing-bar"><Link to="/" data-go="top">{person.name}</Link><Nav label="Contact section" /></div>
    <div className="contact">
      <h2>{closing.open}</h2>
      <p className="contact-mail"><a href={`mailto:${person.email}`}>{person.email}</a></p>
    </div>
    <div className="closing-cols">{closing.columns.map((c) => <div key={c.title}><h3>{c.title}</h3>{c.text.map((t) => <p key={t}>{t}</p>)}</div>)}</div>
    <p className="more-links">
      <Link className="stack-link" to="/stack">The languages, frameworks and tools I use<span aria-hidden="true">→</span></Link>
      <Link className="stack-link" to="/how-i-work">More about how I work<span aria-hidden="true">→</span></Link>
    </p>
    <div className="closing-foot">
      <div className="closing-links"><div><Contacts /></div><Clock /></div>
      <div className="closing-name" aria-hidden="true">{person.name}</div>
    </div>
  </section>
);

type Props = {
  /** A page lies over it. */
  covered: boolean;
  staged: boolean;
  open(i: number): void;
  theme(id: ProjectId | null): void;
  stage: React.RefObject<Stage | null>;
};

export const Front = memo(function Front({ covered, staged, open, theme, stage }: Props) {
  const front = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!staged) return;
    const made = (stage.current = createStage(front.current!, { open, theme }));
    return () => { made.destroy(); stage.current = null; };
  }, [staged, open, theme, stage]);
  return (
    <div className="front" ref={front} id={covered ? undefined : "main"} role={covered ? undefined : "main"} tabIndex={-1} inert={covered}>
      <div className="track">
        {Array.from({ length: projects.length + 2 }, (_, i) => <i key={i} className="snap" style={{ top: `calc(var(--screen) * ${(0.9 * i).toFixed(1)})` }} />)}
        <div className="stage" id="projects">
          <h1 className="name" aria-label={person.name}>{[...person.name].map((c, i) => <span key={i} aria-hidden="true" style={vars({ "--j": i })}>{c === " " ? " " : c}</span>)}</h1>
          <Home />
          {projects.map((p, i) => <Scene key={p.id} project={p} i={i} />)}
          {projects.map((p, i) => <Sheet key={p.id} project={p} i={i} />)}
          <Tour />
        </div>
      </div>
      <Closing />
    </div>
  );
});
