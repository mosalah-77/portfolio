import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { fixcityStages, honeypotSession, newTab, pages, pictures, projects, type Project, type Section } from "../content";
import { showAsText } from "../stage/as-text";
import { risen, useDrawing, usePageScroll, type Figure } from "../stage/drawing";
import { hasMouse, prefersStill } from "../stage/math";
import { ids, nextStyle, pageStyle, type ProjectId } from "../themes";
import { AgentHead, AgentHow } from "./agent";
import { demos } from "./demos";
import { PageFoot, Spec } from "./front";

/** The honeypot's dashboard, which can also be read as text characters. */
function Dashboard() {
  const box = useRef<HTMLDivElement>(null);
  const [tap, setTap] = useState(false);
  useEffect(() => {
    setTap(!hasMouse());
    if (!prefersStill()) return showAsText(box.current!);
  }, []);
  return (
    <div className="as-text-wrap">
      <div className="as-text" ref={box}><img {...pictures.dashboard} alt="The honeypot's dashboard: counts of logins and commands, and a live log of what was tried." /></div>
      <p className="as-text-hint">{tap ? "Tap the dashboard to see it as text." : "Move over the dashboard to see it as text."}</p>
    </div>
  );
}

const phones = [
  { ...pictures.roles, caption: "Three roles to try" },
  { ...pictures.phone, caption: "The resident's home screen" },
  { ...pictures.detail, caption: "One report, tracked" },
  { ...pictures.arabic, caption: "The same app in Arabic" },
];
const Phones = () => <div className="phones">{phones.map(({ caption, ...p }) => <figure key={caption}><img {...p} alt="" /><figcaption>{caption}</figcaption></figure>)}</div>;

function Head({ project: p }: { project: Project }) {
  return (
    <header className={p.id === "fixcity" ? "page-head has-phones" : "page-head"}>
      <div>
        <h1>{p.name}</h1>
        <p>{p.line}</p>
        <Spec facts={p.facts} />
        <div className="page-links">
          {p.demo && <a href={p.demo} {...newTab}>Live site</a>}
          {p.code && <a href={p.code} {...newTab}>Code</a>}
        </div>
      </div>
      {p.id === "samepage" && <img {...pictures.samepage} alt="Samepage on a studio's screen: the brief as a conversation, with its progress beside it." />}
      {p.id === "oriel" && <img {...pictures.living} alt="A cream living room from the Oriel & Reed gallery." />}
      {p.id === "fixcity" && <Phones />}
      {p.id === "honeypot" && <Dashboard />}
    </header>
  );
}

function HowItWorks({ id, figure, title }: { id: Exclude<ProjectId, "fitter">; figure: Figure; title: React.ReactNode }) {
  const { steps, drawing } = pages[id], Demo = demos[id];
  const { ref, at, pick } = useDrawing(figure, steps);
  return (
    <section className="section how">
      {title}
      <div className="section-body how-demo">
        <div ref={ref} className="drawing" data-hairline={figure.name} role="img" aria-label={drawing} />
        <Demo pick={pick} />
        <ol className="steps">{steps.map((s, n) => <li key={n}><button type="button" aria-current={n === at ? "step" : undefined} onClick={() => pick(n)}><b>{n + 1}</b><span>{s.text}</span></button></li>)}</ol>
      </div>
    </section>
  );
}

// What sits under a section's text.

const rooms = [{ ...pictures.olive, caption: "Olive sitting room" }, { ...pictures.kitchen, caption: "Timber kitchen" }, { ...pictures.bedroom, caption: "Linen bedroom" }];
const Rooms = () => <div className="rooms">{rooms.map(({ caption, ...p }) => <figure key={caption}><img {...p} alt="" loading="lazy" /><figcaption>{caption}</figcaption></figure>)}</div>;

/** The four stages of a report, which light up as they are scrolled past. */
function Stages() {
  const row = useRef<HTMLOListElement>(null);
  const [lit, setLit] = useState(0);
  usePageScroll(row, (page) => { const t = prefersStill() ? 1 : risen(row.current!, page); setLit(fixcityStages.filter((_, k) => t > (k + 0.4) / 4).length); });
  return <ol className="stages" ref={row}>{fixcityStages.map((s, k) => <li key={s.name} className={k < lit ? "lit" : undefined}><b>{s.name}</b>{s.text}</li>)}</ol>;
}

/** One visit to the decoy, line by line with the scroll. */
function Session() {
  const { seen, logged } = honeypotSession;
  const box = useRef<HTMLDivElement>(null);
  const [upTo, setUpTo] = useState(seen.length);
  usePageScroll(box, (page) => setUpTo(prefersStill() ? seen.length : Math.ceil(risen(box.current!, page, 0.85, 0.2) * 9)));
  return (
    <div className="session" ref={box}>
      <figure><figcaption>What the visitor sees</figcaption><ol>{seen.map((t, k) => <li key={k} className={k >= upTo ? "dimmed" : undefined}>{t}</li>)}</ol></figure>
      <figure className="is-log"><figcaption>What the log keeps</figcaption><ol>{logged.map((e) => <li key={e.at} className={e.at >= upTo ? "dimmed" : undefined}><b>{e.kind}</b> {e.text}{"note" in e && <i> {e.note}</i>}</li>)}</ol></figure>
    </div>
  );
}

const Walkthrough = () => (
  <video className="clip" controls playsInline preload="none" poster="/img/samepage-walkthrough.webp" width="1280" height="720" aria-label="A walkthrough of Samepage, without sound">
    <source src="/media/samepage-walkthrough.mp4" type="video/mp4" />
  </video>
);
const shows = { rooms: Rooms, stages: Stages, session: Session, walkthrough: Walkthrough };

function PageSection({ title, text, facts, note, show }: Section) {
  const Show = show && shows[show];
  return (
    <section className="section">
      <div className="section-name"><h2>{title}</h2></div>
      <div className="section-body">
        {facts ? <dl className="facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl> : <div className="prose">{text?.map((t) => <p key={t}>{t}</p>)}{note && <p className="footnote">{note}</p>}</div>}
        {Show && <Show />}
      </div>
    </section>
  );
}

/** Sections still below the fold rise in as they are reached. Nothing is hidden in the HTML. */
function useReveal(page: React.RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    if (prefersStill()) return;
    const root = page.current!, fold = root.clientHeight * 0.93;
    const below = [...root.querySelectorAll<HTMLElement>(".section")].filter((s) => s.offsetTop >= fold);
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("shown"); seen.unobserve(e.target); }
    }, { root, rootMargin: "0px 0px -7% 0px" });
    for (const s of below) { s.classList.add("reveal"); seen.observe(s); }
    return () => { seen.disconnect(); below.forEach((s) => s.classList.remove("reveal", "shown")); };
  }, [page]);
}

/** On Samepage a section's name sits in a speech bubble, drawn in to the width its wrapped lines need. */
function useBubbles(page: React.RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    if (!on) return;
    const fit = () => page.current?.querySelectorAll<HTMLElement>(".section-name h2").forEach((h) => {
      h.style.width = "";
      const lines = document.createRange();
      lines.selectNodeContents(h);
      const scale = h.offsetWidth / h.getBoundingClientRect().width;
      h.style.width = `${Math.ceil(Math.max(...[...lines.getClientRects()].map((r) => r.width)) * scale + 33)}px`;
    });
    const resized = new ResizeObserver(fit);
    resized.observe(page.current!);
    document.fonts.ready.then(fit);
    return () => resized.disconnect();
  }, [page, on]);
}

export function ProjectPage({ id, figure }: { id: ProjectId; figure: Figure }) {
  const page = useRef<HTMLElement>(null);
  const i = ids.indexOf(id), project = projects[i], before = projects[i - 1], next = projects[i + 1], { hint, sections } = pages[id];
  useReveal(page);
  useBubbles(page, id === "samepage");
  const title = <div className="section-name"><h2>How it works</h2><p className="hint">{hint}</p></div>;
  return (
    <main ref={page} id="main" tabIndex={-1} className={`page is-${id}`} style={pageStyle(id)}>
      <nav className="page-bar" aria-label="Projects">
        <strong className="page-name">{project.name}</strong>
        <span className="page-count">{i + 1} / {projects.length}</span>
        {before && <Link className="is-prev" to={`/${before.slug}`} aria-label={`Previous project: ${before.name}`}><i aria-hidden="true">←</i><span>Previous</span></Link>}
        {next && <Link className="is-next" to={`/${next.slug}`} aria-label={`Next project: ${next.name}`}><span>Next</span><i aria-hidden="true">→</i></Link>}
        <Link to={`/#${project.slug}`} aria-label="Close project">Close</Link>
      </nav>
      <article className="page-content">
        {id === "fitter" ? <AgentHead /> : <Head project={project} />}
        {id === "fitter" ? <AgentHow figure={figure} title={title} /> : <HowItWorks id={id} figure={figure} title={title} />}
        {sections.map((s) => <PageSection key={s.title} {...s} />)}
        <PageFoot />
        <Link className="next-project" to={next ? `/${next.slug}` : "/#projects"} style={nextStyle(next?.id)}>
          <span>{next ? "Next project" : "Back to"}</span><strong>{next?.name ?? "All projects"}</strong>
        </Link>
      </article>
    </main>
  );
}
