import { useContext, useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, type MetaArgs } from "react-router";
import { figures } from "../figures";
import { Leads, Passage, Tile } from "../passage";
import { projects } from "../projects";
import type { Project, Section } from "../projects/types";
import { pageMeta } from "../site";
import { Contact, lookStyle, Pic, Room, Scene, side, useGround } from "./parts";
import "../figures/figures.css";

const find = (path: string) => projects.findIndex((p) => `/${p.slug}` === path.toLowerCase().replace(/\/$/, ""));

export const meta = ({ location }: MetaArgs) => {
  const p = projects[find(location.pathname)];
  return pageMeta(`/${p.slug}`, p.card ?? "portfolio", p.line, p.name);
};

/** The first column of a log's line says what it is and the third how it went. */
const columns = (line: string) => line.split(/(\s{2,})/).map((s, k) => (k === 0 && s !== line ? <b key={k}>{s}</b> : k === 4 ? <i key={k}>{s}</i> : s));

/** A log's lines and FixCity's stages light up one after another as they come up the window. Without this, or with less motion asked for, all of them are lit. */
function lighting(page: HTMLElement) {
  const boxes = [...page.querySelectorAll(".part:not(.how) .log, .is-fixcity .spec + .part dl")].map((box) => {
    const parts = [...box.querySelectorAll<HTMLElement>("li, dl > div")].map((el, k) => ({ el, at: Number(el.dataset.at ?? k + 1) }));
    return { box, parts, last: Math.max(...parts.map((p) => p.at)) };
  });
  const look = () => {
    for (const { box, parts, last } of boxes) {
      const up = Math.min(1, Math.max(0, (0.85 - box.getBoundingClientRect().top / innerHeight) / 0.6)); // from low in the window to a quarter from its top
      for (const { el, at } of parts) el.classList.toggle("dim", at > up * (last + 1));
    }
  };
  look();
  addEventListener("scroll", look, { passive: true });
  return () => removeEventListener("scroll", look);
}

function Part({ title, text, facts, log, clip, pictures, note }: Section) {
  return (
    <section className="part">
      <h2><span>{title}</span></h2>
      <div>
        {text?.map((t) => <p key={t}>{t}</p>)}
        {facts && <dl>{facts.map(([claim, detail]) => <div key={claim}><dt>{claim}</dt><dd>{detail}</dd></div>)}</dl>}
        {log && <div className="log">{log.map((l) => <figure key={l.title}><figcaption>{l.title}</figcaption><ol>{l.lines.map((line, k) => <li key={k} data-at={l.at?.[k] ?? k + 1}>{columns(line)}</li>)}</ol></figure>)}</div>}
        {clip && <video controls playsInline preload="none" poster={`/img/${clip.poster}.webp`} width={clip.width} height={clip.height} aria-label={clip.label}><source src={`/media/${clip.file}.mp4`} type="video/mp4" /></video>}
        {pictures && <div className="pictures">{pictures.map((p) => <Pic key={p.name} picture={p} sizes="(max-width: 800px) 92vw, 30vw" />)}</div>}
        {note && <p className="note">{note}</p>}
      </div>
    </section>
  );
}

function How({ project: p }: { project: Project }) {
  const figure = figures[p.slug];
  if (figure) return <section className="part how"><h2><span>How it works</span></h2><p className="hint">{figure.hint}</p><figure.Try steps={p.steps} /></section>;
  return <section className="part"><h2><span>How it works</span></h2><ol className="steps">{p.steps.map((s) => <li key={s}><p>{s}</p></li>)}</ol></section>;
}

/** What the page is written on. Without colours of its own it is a dark tint of the project's. */
const paperStyle = ({ paper }: Project) => (paper ? { "--paper": paper.ground, "--text": paper.ink, "--accent": paper.accent } : undefined) as React.CSSProperties | undefined;

export default function ProjectPage() {
  const i = Math.max(0, find(useLocation().pathname)), p = projects[i], next = projects[(i + 1) % projects.length];
  const head = useRef<HTMLElement>(null), passage = useContext(Passage);
  useGround(p.look.ground, p.look.ink);
  useLayoutEffect(() => () => passage.leave(p), [p]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const page = head.current!.parentElement!, stops = [lighting(page), figures[p.slug]?.picture?.(head.current!.querySelector<HTMLElement>(".pic")!)];
    return () => stops.forEach((stop) => stop?.());
  }, [p]);
  return (
    <main id="main" tabIndex={-1} className={`project is-${p.slug}`} style={lookStyle(p)} key={p.slug}>
      <Room slug={p.slug} />
      <header className={side(p)} ref={head}><Scene project={p} page eager /></header>
      <div className={parseInt(p.paper?.ground.slice(3, 5) ?? "0", 16) > 140 ? "reading pale" : "reading"} style={paperStyle(p)}>
        <How project={p} />
        <dl className="spec">{p.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {p.sections.map((s) => <Part key={s.title} {...s} />)}
      </div>
      <nav className="next" aria-label="Next project"><Tile project={next} sizes="(max-width: 800px) 92vw, 50vw"><span>Next project</span><b>{next.name}</b></Tile></nav>
      <footer className="end"><Contact /><Leads to="/#projects" title="Projects">All projects</Leads></footer>
    </main>
  );
}
