import { createContext, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { clamp, lightOf, passing, wallNow } from "./flight";
import { lookStyle, Pic, ratio, ROOM, Scene, side } from "./pages/parts";
import type { Project } from "./projects/types";

// How one page turns into another: what was clicked grows until it is the window, and the next page is there.
// A project's card brings its picture along, which travels to its place on the page. Going back to the list, the same thing runs the other way. A link in the menu grows into a plain sheet with the page's title on it.
// From its stop on the front page a project is entered through its picture: the camera goes into it, and the page comes up from behind it.
// The page itself is put underneath only once everything is covered, so the work of making it is never seen.
// Only a plain colour and a picture move, nothing is clipped, and what lies underneath waits. That is cheap even on a computer that draws the page without a graphics chip.

/** How a project stands at its stop on the front page: its light, how its picture is turned, and whether it is made of page elements there, so that the same elements over it can't be told from it. */
type Standing = { light?: HTMLCanvasElement; tilt: string; same?: boolean };
type Move =
  /** `card` is what it opens from. Going back it is looked up in `list`. */
  | { project: Project; card?: HTMLElement; list?: HTMLElement; to?: undefined; stop?: undefined }
  /** From its stop, and `back` to it. */
  | { project: Project; stop: Standing; back?: boolean; to?: undefined }
  | { to: string; title?: string; link: HTMLElement };
/** Where a move leads. Nothing for one that goes back. */
const goal = (m: Move) => m.to ?? (("list" in m && m.list) || ("back" in m && m.back) ? "" : m.project.slug);
const plain = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !document.documentElement.classList.contains("fly");
export const other = (e: React.MouseEvent) => e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !!e.button || plain(); // a new tab, or no movement wanted

export const Passage = createContext<{ open(m: Move): void; enter(p: Project, stop: Standing): void; leave(p: Project): void; close(list: HTMLElement): void }>(null!);

export function Passages({ children }: { children: React.ReactNode }) {
  const [now, setNow] = useState<{ move: Move; n: number } | null>(null), count = useRef(0), left = useRef<{ project: Project; at: number }>(undefined), entered = useRef<string>(undefined); // `entered`: the place in the browser's history a project was entered from
  const passage = useMemo(() => {
    // Each move is a new one with a key of its own, so a second click takes over from the first. Clicking the same thing twice doesn't start it again.
    const open = (move: Move) => { const n = ++count.current; setNow((was) => (was && goal(move) && goal(was.move) === goal(move) ? was : { move, n })); };
    return {
      open,
      enter(project: Project, stop: Standing) { entered.current = project.slug + history.state?.key; open({ project, stop }); },
      /** A project's page is going away, with its first screen showing. */
      leave(project: Project) { left.current = scrollY < innerHeight / 2 ? { project, at: performance.now() } : undefined; },
      close(list: HTMLElement) {
        const was = left.current;
        left.current = undefined;
        if (!was || performance.now() - was.at > 1000 || plain()) return;
        const { project } = was, from = entered.current === project.slug + history.state?.key;
        const move: Move = from ? { project, stop: { light: lightOf(project.slug) ?? undefined, tilt: "none" }, back: true } : { project, list }, n = ++count.current;
        setNow((was) => was ?? { move, n });
      },
    };
  }, []), move = now?.move, done = () => setNow((is) => (is === now ? null : is));
  return <Passage value={passage}>{children}{move && (move.to !== undefined ? <Sheet key={now.n} {...move} done={done} /> : move.stop ? <Through key={now.n} {...move} done={done} /> : <Cover key={now.n} {...move} done={done} />)}</Passage>;
}

const GROW = "cubic-bezier(0.6, 0, 0.12, 1)", COME = "cubic-bezier(0.16, 1, 0.3, 1)";
/** From where something is to where it belongs. The ground is a little larger than the window, so that its round corners end up outside it. */
const over = (a: DOMRect, b: DOMRect, even = false) => `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${even ? a.width / b.width : a.height / b.height})`;
const painted = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** The ground grows from something on the page, and the fill inside it goes along once the ground is there. */
function growing(el: HTMLElement, from: DOMRect, timing: KeyframeAnimationOptions, shown: number) {
  const ground = el.querySelector<HTMLElement>(".ground")!, fill = el.querySelector<HTMLElement>(".fill")!, transform = [over(from, ground.getBoundingClientRect()), "none"];
  fill.animate({ transform }, timing);
  fill.animate({ visibility: ["hidden", "visible"] }, { duration: 1, delay: shown, fill: "both", direction: timing.direction });
  return ground.animate({ transform }, timing);
}

/** Runs while it is on the page. `run` is given a way to ask whether it has gone. */
function useMove(run: (gone: () => boolean) => void | (() => void), done: () => void) {
  useLayoutEffect(() => {
    let gone = false;
    passing.now = true;
    const stop = run(() => gone);
    addEventListener("popstate", done);
    return () => { gone = true; passing.now = false; stop?.(); removeEventListener("popstate", done); };
  }, []);
}

function Cover({ project: p, card: from, list, done }: { project: Project; card?: HTMLElement; list?: HTMLElement; done(): void }) {
  const box = useRef<HTMLDivElement>(null), navigate = useNavigate();
  useMove((gone) => {
    const el = box.current!, pic = el.querySelector<HTMLElement>(".pic")!, cut = pic.parentElement!, words = el.querySelector(".words")!, ground = el.querySelector<HTMLElement>(".ground")!, back = !!list;
    const run = (at: HTMLElement) => {
      const card = at.getBoundingClientRect(), own = at.querySelector(".pic")?.getBoundingClientRect(), to = pic.getBoundingClientRect();
      if (card.top > innerHeight || card.bottom < 0) { if (!back) navigate(`/${p.slug}`); return done(); } // it isn't on the screen, so there is nothing to show
      const timing = { duration: back ? 520 : 640, easing: GROW, fill: "both", direction: back ? "reverse" : "normal" } as const;
      const grow = growing(el, card, timing, back ? 405 : 115);
      const wide = card.width * 0.6, picture = own ?? new DOMRect(card.left + card.width * 0.2, card.top, wide, (wide * to.height) / to.width); // without a picture of its own, it comes out of the middle
      // Part of the picture can hang out of the card, where it isn't seen. The window round the picture starts that much higher and the picture that much lower in it, so it is cut there without being painted again for every frame.
      const up = own ? Math.max(0, (picture.bottom - card.bottom) / picture.height) * to.height + (cut.offsetHeight - to.height) / 2 : 0;
      cut.animate({ transform: [`${over(picture, to, true)} translateY(${-up}px)`, "none"] }, timing);
      pic.animate({ transform: [`translateY(${up}px)`, "none"] }, timing);
      if (back) words.animate({ opacity: [1, 0] }, { duration: 160, fill: "both" });
      else words.animate({ opacity: [0, 1], transform: ["translateY(24px)", "none"] }, { duration: 420, delay: 330, easing: COME, fill: "both" });
      // At the card's end the colour and the picture are where the card has its own, so only its label is seen to change.
      const brief = { duration: 110, delay: back ? 410 : 0, fill: "both", direction: back ? "reverse" : "normal" } as const;
      ground.animate({ opacity: [0, 1] }, brief);
      cut.animate({ opacity: [0, 1] }, own ? brief : { duration: 260, delay: 90, fill: "both" });
      (light ?? dawn).animate({ opacity: back ? [1, 0] : [0, 1] }, { duration: 260, delay: back ? 0 : 380, fill: "both" });
      grow.finished.then(async () => {
        if (gone()) return;
        if (!back) { await navigate(`/${p.slug}`); await painted(); } // it has been drawn underneath
        done();
      }, () => {});
    };
    const dawn = el.querySelector<HTMLElement>(".dawn")!; // the page's light, which comes up on the way there and is gone by the time it is a card
    // Going back, this looks like the page that was left until the browser has put the list where it was. Only then is it known where the card is.
    const light = (back && lightOf(p.slug)) || null;
    if (light) dawn.replaceWith(light);
    if (from) run(from);
    else requestAnimationFrame(() => { if (!gone()) run(list!.querySelector<HTMLElement>(`.card[href="/${p.slug}"]`)!); });
    return () => light?.remove();
  }, done);
  return <div ref={box} className="passage" style={lookStyle(p)} aria-hidden="true" inert><div className="ground" /><div className="fill"><div className="dawn" /></div><header className={side(p)}><Scene project={p} page eager cut /></header></div>;
}

/**
 * One camera move: the project's picture comes towards you until it is larger than the window, and what it stood in front of, the project's page, arrives from behind it.
 * `q` is how far the camera has come; everything else follows from it.
 */
function Through({ project: p, stop: { light, tilt, same }, back, done }: { project: Project; stop: Standing; back?: boolean; done(): void }) {
  const box = useRef<HTMLDivElement>(null), navigate = useNavigate();
  useMove((gone) => {
    const el = box.current!, [far, near] = el.querySelectorAll<HTMLElement>("header"), W = el.offsetWidth, H = near.offsetHeight, fill = el.querySelector(".fill")!;
    const pic = near.querySelector<HTMLElement>(".pic")!, a = pic.getBoundingClientRect(), cx = a.left + a.width / 2, cy = a.top + a.height / 2;
    if (light) fill.replaceChildren(light);
    passing.all = true;
    const K = clamp((W / a.width) * 1.5, 2.3, 3), duration = back ? 760 : 960;
    const eased = (t: number) => { const q = 1 - (1 - t ** 2) ** 3.4; return back ? 1 - q : q; }, part = (q: number, from: number, to: number) => clamp((q - from) / (to - from));
    const film = (what: Element, at: (q: number) => Keyframe) => what.animate(Array.from({ length: 41 }, (_, k) => at(eased(k / 40))), { duration, fill: "both" });
    /** A scene at this size, with its point (x, y) on the line from the picture's middle to the window's. */
    const seen = (z: number, x: number, y: number, off: number) => ({ transform: `translate(${W / 2 + (cx - W / 2) * off - x * z}px, ${H / 2 + (cy - H / 2) * off - y * z}px) scale(${z})` });
    const run = film(near, (q) => seen(K ** q, cx, cy, (1 - q) ** 2 * K ** q));
    film(far, (q) => seen(1.6 ** (q - 1), W / 2, H / 2, (1 - q) ** 2)); // further away, so it grows less
    film(near.querySelector(".words")!, (q) => ({ opacity: 1 - part(q, 0.04, 0.4) }));
    // The page is there behind the picture before that lets it through, so there is always something to look at.
    film(pic, (q) => ({ opacity: 1 - part(q, 0.6, 0.9) }));
    film(far.querySelector(".pic")!, (q) => ({ opacity: part(q, 0.5, 0.54) }));
    film(far.querySelector(".words")!, (q) => ({ opacity: part(q, 0.76, 0.96) }));
    if (!back) {
      if (!same) el.animate({ opacity: [0, 1] }, { duration: 60 });
      pic.animate({ transform: [tilt, "none"] }, { duration: 300, easing: "ease-out" });
    }
    run.finished.then(async () => {
      if (gone()) return;
      if (!back) { await navigate(`/${p.slug}`); await painted(); }
      done();
    }, () => {});
    return () => { passing.all = false; };
  }, done);
  return <div ref={box} className="passage through" style={lookStyle(p)} aria-hidden="true" inert><div className="fill"><div className="dawn" /></div><header className={side(p)}><Scene project={p} page eager /></header><header className={side(p)}><Scene project={p} eager /></header></div>;
}

/** A menu link that becomes a page. */
function Sheet({ to, title, link, done }: Extract<Move, { to: string }> & { done(): void }) {
  const box = useRef<HTMLDivElement>(null), navigate = useNavigate();
  useMove((gone) => {
    const el = box.current!, ground = el.querySelector<HTMLElement>(".ground")!, at = link.getBoundingClientRect(), wall = wallNow();
    if (wall) el.querySelector(".fill")!.append(wall);
    ground.animate({ opacity: [0, 1] }, { duration: 90, fill: "both" });
    el.querySelector("h1, h2")?.animate({ opacity: [0, 1], transform: ["translateY(28px)", "none"] }, { duration: 300, delay: 300, easing: COME, fill: "both" }); // not before the sheet is there
    growing(el, new DOMRect(at.left - 12, at.top, at.width + 24, at.height), { duration: 480, easing: GROW, fill: "both" }, 95).finished.then(async () => {
      if (gone()) return;
      await navigate(to);
      await painted();
      await el.animate({ opacity: [1, 0] }, { duration: 180, fill: "both" }).finished;
      done();
    }, () => {});
  }, done);
  return <div ref={box} className="passage sheet" style={{ "--ground": ROOM } as React.CSSProperties} aria-hidden="true" inert><div className="ground" /><div className="fill" />{title && <div className={to === "/#projects" ? "all" : "plain"}>{to === "/#projects" ? <h2>{title}</h2> : <h1>{title}</h1>}</div>}</div>;
}

/** For a link in the menu: the page it leads to grows out of it. */
function useSheet() {
  const { open } = useContext(Passage), here = useLocation().pathname;
  return (to: string, title?: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    const path = to.split("#")[0];
    if (other(e) || path === here) return; // within the front page it moves by itself
    if (to === "/#projects" && scrollY < innerHeight / 2 && document.querySelector("main.project")) return; // the page goes into its card
    e.preventDefault();
    open({ to, title, link: e.currentTarget });
  };
}

const ready = new Set<string>();
/** Fetches the page's picture at the size it will need, so that it is there when the card opens. */
const fetchPicture = (p: Project) => {
  const image = new Image(), { name, width } = p.picture;
  image.sizes = "57vw";
  image.srcset = `/img/${name}-small.webp ${width / 2}w, /img/${name}.webp ${width}w`;
  return image.decode().then(() => { ready.add(p.slug); }, () => {});
};

/** For a link that opens into a project's page. */
export function useOpen(p: Project) {
  const { open } = useContext(Passage);
  return {
    onPointerEnter: () => { fetchPicture(p); },
    onClick: async (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (other(e)) return;
      e.preventDefault();
      const card = e.currentTarget;
      if (!ready.has(p.slug)) await Promise.race([fetchPicture(p), new Promise((r) => setTimeout(r, 250))]);
      open({ project: p, card });
    },
  };
}

/** For a project's picture and its link at its stop on the front page: the way into its page is through the picture. `now` is how it looks at that moment. */
export function useEnter(p: Project, now: () => Standing | undefined) {
  const { enter } = useContext(Passage);
  return async (e: React.MouseEvent<HTMLElement>) => {
    if (other(e)) return;
    e.preventDefault();
    if (!ready.has(p.slug)) await Promise.race([fetchPicture(p), new Promise((r) => setTimeout(r, 250))]);
    enter(p, now() ?? { tilt: "none" });
  };
}

/** A project as a card in its own colours, which opens into its page. */
export const Tile = ({ project: p, note, sizes, children }: { project: Project; note?: React.ReactNode; sizes: string; children?: React.ReactNode }) => (
  <Link className="card" to={`/${p.slug}`} prefetch="intent" style={lookStyle(p)} {...useOpen(p)}>
    <span className="label">{children ?? <b>{p.name}</b>}{note}</span>
    <span className="pic" style={ratio(p)}><Pic picture={p.picture} sizes={sizes} eager /></span>
  </Link>
);

/** Any other link to a project. It opens into the project's page too. */
export const Opens = ({ project: p, className, children }: { project: Project; className?: string; children: React.ReactNode }) => <Link className={className} to={`/${p.slug}`} prefetch="intent" {...useOpen(p)}>{children}</Link>;

/** A link to one of the other pages, which grows out of it. */
export const Leads = ({ to, title, ...rest }: { to: string; title?: string } & Omit<React.ComponentProps<typeof Link>, "to">) => <Link to={to} onClick={useSheet()(to, title)} {...rest} />;
