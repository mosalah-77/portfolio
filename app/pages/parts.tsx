import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { behind } from "../flight";
import { projects } from "../projects";
import type { Picture, Project } from "../projects/types";
import { newTab, open, person } from "../site";

export const ROOM = "#0c0d0f";

/** The room a page stands in: a project's own, or the one at the end of the front page. */
export function Room({ slug }: { slug?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => (document.documentElement.classList.contains("fly") ? behind(canvas.current!, projects, ROOM, slug) : undefined), [slug]);
  return <canvas ref={canvas} className="room" aria-hidden="true" />;
}

/** Safari tints its toolbars from the page's own background, so that follows what is on screen. */
/** The page's ground, and the colour the name in the header is written in over it. */
export function useGround(ground: string, ink = "") {
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    root.backgroundColor = ground;
    root.setProperty("--bar-ink", ink);
    return () => { root.backgroundColor = ""; root.removeProperty("--bar-ink"); };
  }, [ground, ink]);
}

export const lookStyle = ({ slug, look, paper }: Project) =>
  ({ "--body": paper?.text ?? "Figtree, sans-serif", "--light": `url(/img/light-${slug}.webp)`, "--light-tall": `url(/img/light-${slug}-tall.webp)`, "--ground": look.ground, "--ink": look.ink, "--face": look.face, "--weight": look.weight, "--tracking": look.tracking }) as CSSProperties;

export const Pic = ({ picture: p, sizes, eager }: { picture: Picture; sizes: string; eager?: boolean }) => (
  <img src={`/img/${p.name}.webp`} srcSet={`/img/${p.name}-small.webp ${p.width / 2}w, /img/${p.name}.webp ${p.width}w`} sizes={sizes} width={p.width} height={p.height} alt={p.alt} loading={eager ? undefined : "lazy"} decoding={eager ? "sync" : "async"} draggable={false} />
);
export const ratio = ({ picture }: Project) => ({ "--ratio": picture.width / picture.height }) as CSSProperties;
const SCENE = "(max-width: 800px) 92vw, 57vw";

/**
 * A project's first screen: its picture in glass with its words beside it. It is the same at its stop on the front page and on its own page,
 * down to the pixel, so going from one to the other only brings in what is different. `cut` puts the picture in a window of its own, for passage.tsx. `enter` is what opens its page from its stop.
 */
export function Scene({ project: p, page, eager, cut, enter }: { project: Project; page?: boolean; eager?: boolean; cut?: boolean; enter?(e: React.MouseEvent<HTMLElement>): void }) {
  const Name = page ? "h1" : "h2", picture = <Pic picture={p.picture} sizes={SCENE} eager={eager} />, pic = <div className="pic" style={ratio(p)}>{picture}</div>;
  return (
    <>
      {page
        ? cut ? <div className="cut">{pic}</div> : pic
        : <Link className="pic" to={`/${p.slug}`} prefetch={eager ? "render" : "intent"} tabIndex={-1} aria-label={`Open ${p.name}`} style={ratio(p)} onClick={enter}>{picture}</Link>}
      <div className="words">
        <Name>{p.name}</Name>
        {p.award && <p className="award"><b>{p.award.title}</b> <span>{p.award.detail}</span></p>}
        <p>{p.line}</p>
        <p className="built">{p.facts.find(([k]) => k === "Built with")?.[1]}</p>
        <div className="links">
          {!page && <Link to={`/${p.slug}`} prefetch="intent" onClick={enter}>See the project</Link>}
          {p.links.slice(0, page ? 2 : 1).map((l) => <a key={l.href} href={l.href} {...newTab}>{l.label}</a>)}
        </div>
      </div>
    </>
  );
}
/** Which side its picture is on. They take turns. */
export const side = (p: Project) => (projects.indexOf(p) % 2 ? "scene flip" : "scene");

/** Starts an email. Many computers have nothing set up for that and do nothing at all, so it copies the address too, and says so. */
export function EmailMe({ className, done = "Address copied" }: { className?: string; done?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(person.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2600); }, () => {});
  return <a className={className} href={`mailto:${person.email}`} onClick={copy}><span aria-live="polite">{copied ? done : "Email me"}</span></a>;
}

/** The end of every page: what I'm free for, and how to reach me. */
export const Contact = () => (
  <section className="contact">
    <h2>Have a role or a project for me?</h2>
    <div>
      <p>{open}</p>
      <ul>
        <li><EmailMe className="button" done="Copied" /></li>
        <li className="address">{person.email}</li>
        <li><a href={person.linkedin} {...newTab}>LinkedIn</a></li>
        <li><a href={person.github} {...newTab}>GitHub</a></li>
      </ul>
    </div>
  </section>
);

/** The plain pages: a title and what goes under it. */
export function Plain({ title, children }: { title: string; children: React.ReactNode }) {
  useGround(ROOM);
  return (
    <main id="main" tabIndex={-1} className="plain">
      <Room />
      <h1>{title}</h1>
      {children}
      <footer className="end"><Contact /></footer>
    </main>
  );
}
