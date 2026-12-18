import { makeBead, makeLayers, tilt } from "./layers";
import { DRUM, hasChip, makeLens, START, type Lens, type Rect, type View } from "./lens";
import type { Project } from "./projects/types";

// The front page's movement. The scroll position says how far through the glass you are; lens.ts draws that, and the words over it are ordinary HTML.
// Where a full-screen shader would be slow, layers.ts shows the same thing out of page elements. The picture is never made coarser to save time.
// With less motion asked for, the wall only drifts and one place fades into the next.
// On the opening the drop of glass is the pointer. Over a button it takes the button's shape and the button lights up; over the text it empties, so the words can be read.
// At a project it waits at the bottom with the next one inside. Scrolling opens it until you are through. Going to the list does the same in one step, past the projects between.

const SCREENS = 1.15; // how far to scroll from one stop to the next, in windows
const LEAP = 950; // how long it takes to go straight to the list, and back to the top
const QUICK = 9.5; // without a graphics chip a fast screen gets every second picture: an even 72 a second looks smoother than 144 that don't all make it
const PAD = 7; // how far round a button the glass lies, in pixels

/** While a page opens or closes over this one, what is underneath waits. Without a graphics chip that leaves the whole computer to the movement. `all` is for when none of it can be seen: then it waits everywhere. */
export const passing = { now: false, all: false };
const TOUCHES = ["touchstart", "touchend", "touchcancel"] as const;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => { const v = clamp(t); return v * v * v * (v * (v * 6 - 15) + 10); };

const fetched = async (name: string) => {
  const image = new Image(), src = `/img/${name}.webp`;
  image.src = src;
  // In the first seconds after an update a new picture can be "not found", so ask once more, past anything that remembers the answer.
  await image.decode().catch(async () => { await new Promise((r) => setTimeout(r, 1000)); image.src = `${src}?again`; await image.decode(); });
  return image;
};
/** `null` when it can't be had. One missing picture must not hold up the others. */
const load = (name: string) => fetched(name).then((image) => createImageBitmap(image)).catch(() => null);

const end = (lens: Lens | null) => lens?.gl.getExtension("WEBGL_lose_context")?.loseContext();

/** Waits until nobody has moved the mouse or scrolled for a while, or until `wait` says not to. Starting the graphics can hold up a slow computer for a moment, and then it isn't noticed. */
const quiet = (ms: number, wait: () => boolean) => new Promise<void>((done) => {
  let timer = 0;
  const again = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { for (const type of ["scroll", "pointermove"]) removeEventListener(type, again); done(); }, wait() ? ms : 0);
  };
  for (const type of ["scroll", "pointermove"]) addEventListener(type, again, { passive: true });
  again();
});

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * What hangs on the drum: how the projects are made, one picture from each in turn, with one of the project's finished screens in the same place for the glass to show.
 * `slots` and `inside` say which of `pictures` that is for each place in a row. When there aren't enough for a row, some hang twice, half a row apart.
 */
function pick(projects: Project[]) {
  const n = DRUM.around, pairs = [0, 1, 2].flatMap((k) => projects.flatMap((p, of) => {
    const screens = [p.picture, ...(p.more ?? [])].map((s) => s.name), front = (p.workings ?? screens)[k];
    return front ? [{ of, front, back: screens[k % screens.length] }] : [];
  })).slice(0, n);
  const names = [...new Set([...pairs.map((p) => p.front), ...pairs.map((p) => p.back)])];
  const places = Array.from({ length: n }, (_, i) => pairs[i < pairs.length ? i : (i + n / 2) % pairs.length]);
  return { pictures: names.map((name) => ({ name, of: pairs.find((p) => p.front === name || p.back === name)!.of })), slots: places.map((p) => names.indexOf(p.front)), inside: places.map((p) => names.indexOf(p.back)) };
}

/**
 * Gives each of these its pictures: the main one of every project for its room, and the drum, first the wall and then what the glass shows. `widths` is how wide the drum's pictures are in each.
 * `front` is what has to be there first. At a project that is the rooms, from that one on, and everywhere else the wall.
 */
function cover(made: Promise<(Lens | null)[]>, widths: number[], projects: Project[], wanted: () => boolean) {
  const { pictures, slots, inside } = pick(projects), n = projects.length, here = Math.round(scrollY / innerHeight / SCREENS) - 1, room = here >= 0 && here < n;
  const put = async (these: typeof pictures, use: (lens: Lens, picture: ImageBitmap | null, k: number, width: number) => void) => {
    const [lenses, ...images] = await Promise.all([made, ...these.map(({ name }) => fetched(`${name}-small`).catch(() => null))]);
    let since = performance.now();
    for (const [k, image] of images.entries()) {
      // One at a time, and the page keeps moving in between.
      if (lenses.length > 1) do { await new Promise(requestAnimationFrame); await new Promise((r) => setTimeout(r)); } while (lenses.some((l) => l && !l.idle()));
      else if (performance.now() - since > 6) { await new Promise((r) => setTimeout(r)); since = performance.now(); }
      if (!wanted() || !lenses.some(Boolean)) return;
      const picture = image && (await createImageBitmap(image));
      lenses.forEach((lens, i) => lens && use(lens, picture, k, widths[i]));
    }
  };
  const after = ({ of }: { of: number }) => (of - here + n) % n, wall = new Set(slots);
  const rooms = () => { const own = pictures.filter((p) => projects[p.of].picture.name === p.name).sort((a, b) => after(a) - after(b)); return put(own, (lens, picture, k) => { if (lens.part !== "wall") lens.picture(own[k].of, picture); }); };
  const drum = async (these: typeof pictures, shown: number[]) => {
    await put(these, (lens, picture, k, width) => {
      if (lens.part === "wall" && shown !== slots) return; // it has no glass to look through
      if (!k && shown === slots) lens.room(lens.part === "wall" ? wall.size : pictures.length, width);
      lens.screen(pictures.indexOf(these[k]), picture, projects[these[k].of].look.ground);
      if (k === these.length - 1) lens.hang(slots, shown);
    });
  };
  const hung = () => drum(pictures.filter((_, i) => wall.has(i)), slots), front = room ? rooms() : hung();
  const all = front.then(async () => {
    if (!room) await rooms();
    else { if (widths.length > 1) await quiet(900, () => wanted() && scrollY > innerHeight / 2); await hung(); }
    await drum(pictures.filter((_, i) => !wall.has(i)), inside);
  });
  return { front, all };
}
const detail = () => (innerWidth < 800 ? 640 : 1024);

/** The room as it was when its page was left: the light on its walls, small, and how far its water had moved. The same place on the next page goes on from there, so nothing jumps. */
type Kept = { slug?: string; light: HTMLCanvasElement; time: number };
let kept: Kept | null = null, left: Kept | null = null;
const NONE: Rect = [0, 0, 0, 0];
/** A small copy, marked as solid so that the browser skips what lies underneath. */
function small(from: HTMLCanvasElement) {
  const light = document.createElement("canvas");
  light.width = 480;
  light.height = Math.round((480 * from.height) / from.width) || 1;
  light.getContext("2d", { alpha: false })!.drawImage(from, 0, 0, light.width, light.height);
  light.className = "kept";
  light.setAttribute("aria-hidden", "true");
  return light;
}
const keep = (from: HTMLCanvasElement, slug: string, time: number) => { kept = left = { slug, light: small(from), time }; };
/** That light, to be seen a moment longer. */
export const lightOf = (slug: string) => (left?.slug === slug ? small(left.light) : null);

/** The wall out of focus, which the list and the plain pages stand in front of, as it was when it was last seen. The next of them starts with it, and the sheet that becomes that page has it on already. */
let dim: Kept | null = null, see: (() => void) | null = null;
export const wallNow = () => { see?.(); return dim && small(dim.light); };
const DRIFT = 0.06; // how fast it turns there
const front = (wide: number): View["orbit"] => [wide / 2, 0.5, Math.max(0.26, wide * 0.19)];
const take = () => { const k = kept; kept = null; return k; };

/** The room behind the other pages: a project's own, or the drum out of focus with the drop beside the title. Both are soft enough to be drawn small; the drop has a canvas of its own. */
export function behind(canvas: HTMLCanvasElement, projects: Project[], room: string, slug?: string) {
  const look = { grounds: projects.map((p) => p.look.ground), room };
  const place = projects.findIndex((p) => p.slug === slug) + 1, n = projects.length, bead = place ? null : makeBead(look);
  const pace = calm() ? 0.5 : 1, got = place ? take() : dim, was = got?.slug === slug ? got : null;
  let lens: Lens | null = null, W = 0, H = 0, raf = 0, last = 0, time = was?.time ?? START, beat = 0, every = 2, late = 16, shown: View | null = null;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 }, pic = canvas.parentElement!.querySelector(".scene .pic");
  let rect: Rect = NONE; // the page's picture, which lights the room from where it stands, wherever the page was opened from
  if (was) canvas.before(was.light);
  const measure = () => { W = canvas.offsetWidth; H = canvas.offsetHeight; const b = pic?.getBoundingClientRect(); if (b) rect = [(b.left + b.width / 2) / H, (b.top + scrollY + b.height / 2) / H, -b.width / 2 / H, b.height / 2 / H]; lens?.size(W, H, H, Math.min(1, Math.sqrt(160000 / (W * H)))); bead?.size(W, H); };
  const draw = (now: number) => {
    if (now - last < QUICK) { raf = requestAnimationFrame(draw); return; }
    const dt = clamp(now - (last || now), 1, 64), wide = W / H;
    last = now;
    time += (dt / 1000) * pace;
    for (const k of ["x", "y"] as const) pointer[k] += (pointer[`t${k}`] - pointer[k]) * (1 - Math.exp(-dt / 160));
    raf = requestAnimationFrame(draw);
    if (passing.now || (place && scrollY > H * 1.4)) return; // the reading covers it
    const radius = wide < 1 ? 0.055 : 0.12, view: View = {
      from: place || n + 1, to: place || n + 1, open: 0, orbit: front(wide),
      drop: [wide * (wide < 1 ? 0.86 : 0.8) + pointer.x * 0.08, (wide < 1 ? 0.155 : 0.25) + pointer.y * 0.05 + Math.sin(time * 0.5) * 0.008 - scrollY / H, radius],
      spin: time * DRIFT, time, pointer: [pointer.x, pointer.y], arrive: 0, speed: 0,
      rects: projects.map(() => rect), glass: [NONE],
    };
    late += (dt - late) * 0.03;
    if (late > 21) every = 3; // it can't keep up: soft light moving this slowly can do with fewer pictures
    if (lens && (beat = (beat + 1) % every) === 0) {
      lens.draw((shown = view));
      if (lens.shown()) canvas.classList.add("ready");
    }
    if (bead) { if (view.drop[1] > -0.3) bead.draw(view, radius); else bead.el.hidden = true; }
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.tx = e.clientX / W - 0.5;
    pointer.ty = e.clientY / H - 0.5;
  };
  const seen = () => { if (lens && shown) { lens.draw(shown, true); dim = { light: small(canvas), time }; } };
  if (!place) see = seen;
  (async () => {
    do await quiet(700, () => canvas.isConnected); while (canvas.isConnected && place && scrollY > H * 1.4); // the page comes in first
    if (!canvas.isConnected) return;
    const made = makeLens(canvas, look, "light", [place ? "NEXT" : "HALL"]).then((l) => (lens = l));
    if (place) { const [l, image] = await Promise.all([made, load(`${projects[place - 1].picture.name}-small`)]); l?.picture(place - 1, image); }
    else await cover(Promise.all([made, bead!.made]), [256, detail()], projects, () => canvas.isConnected).all;
    if (!canvas.isConnected) return;
    if (bead && (await bead.made)) { canvas.after(bead.el); bead.el.classList.add("room"); }
    measure();
    bead?.el.classList.add("ready");
    raf = requestAnimationFrame(draw);
  })();
  const resized = new ResizeObserver(measure), lost = () => { lens = null; canvas.classList.remove("ready"); }; // the still of the room's light is under it
  resized.observe(canvas);
  canvas.addEventListener("webglcontextlost", lost);
  addEventListener("pointermove", move, { passive: true });
  return () => {
    cancelAnimationFrame(raf);
    resized.disconnect();
    canvas.removeEventListener("webglcontextlost", lost);
    removeEventListener("pointermove", move);
    if (!place) { seen(); see = null; }
    else if (lens && shown) { lens.draw(shown, true); keep(canvas, slug!, time); }
    was?.light.remove();
    bead?.stop();
    end(lens);
  };
}
/** The name as a picture, letter for letter where the browser put it, so that it can bend. */
function writeName(h1: HTMLElement, scale: number) {
  const box = h1.getBoundingClientRect(), style = getComputedStyle(h1), pad = parseFloat(style.fontSize) * 0.35;
  const canvas = document.createElement("canvas"), c = canvas.getContext("2d")!;
  canvas.width = (box.width + pad * 2) * scale;
  canvas.height = (box.height + pad * 2) * scale;
  c.scale(scale, scale);
  c.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  c.fillStyle = "#fff";
  const up = c.measureText("M").fontBoundingBoxAscent, text = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT), range = document.createRange();
  while (text.nextNode()) {
    const node = text.currentNode as Text;
    [...node.data].forEach((letter, i) => {
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const r = range.getBoundingClientRect();
      c.fillText(letter, r.left - box.left + pad, r.top - box.top + pad + up);
    });
  }
  return { canvas, pad };
}

export function fly(root: HTMLElement, projects: Project[], room: string) {
  const space = root.firstElementChild as HTMLElement;
  const canvas = space.querySelector("canvas")!;
  let lens: Lens | null = null;
  let layers: ReturnType<typeof makeLayers> | null = null, leaving = false;
  let swap: (() => void) | null = null, old: Lens | null = null;
  const hello = space.querySelector<HTMLElement>(".hello")!, h1 = hello.querySelector("h1")!;
  const screen = space.querySelector<HTMLElement>(".screen")!; // the window with a phone's toolbars showing
  const stops = [...space.querySelectorAll<HTMLElement>(".stop")];
  const pics = stops.map((s) => s.querySelector<HTMLElement>(".pic")!), words = stops.map((s) => s.querySelector<HTMLElement>(".words")!);
  const drop = space.querySelector<HTMLAnchorElement>(".drop")!;
  const list = root.querySelector<HTMLElement>(".all")!;
  const header = document.querySelector<HTMLElement>(".bar")!, menu = header.querySelector<HTMLElement>(".menu")!;
  const n = projects.length, was = take(), wall = dim;
  for (const k of [was, wall]) if (k) space.prepend(k.light);
  const unkeep = () => { was?.light.remove(); wall?.light.remove(); }; // once there is light of its own
  const grounds = [room, ...projects.map((p) => p.look.ground), room], inks = ["", ...projects.map((p) => p.look.ink), ""]; // "": the header's own pale

  const still = calm();
  let W = 0, H = 0, narrow = false, sharp = 1, rects: Rect[] = [], glass: Rect[] = [], orbit: View["orbit"] = [0, 0, 0], bud: Rect = [0, 0, 0, 0], under: [number, number] = [2, 3], signed = [0, 0]; // `under`: between these heights the name ends and the text begins
  let at = -1, raf = 0, last = 0, frames = 0, opening = 0, ready = false, spin = (wall?.time ?? 0) * DRIFT, time = was?.time ?? START, speed = 0, grown = 0, place = -1;
  let from = scrollY, way = 0, held = false, pause = 0, shown_ = Infinity;
  const pace: number[] = [];
  let slow = 0, capped = false;
  const spare = matchMedia("(pointer: coarse)").matches || "GestureEvent" in window;
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let hand = 0, touched = false; // whether the pointer has the drop
  const ring = Object.assign(document.createElement("div"), { className: "hold", hidden: true }); // the glass in the shape of a button
  type Hold = { el: HTMLElement; x: number; y: number; w: number; h: number; round: number; reach: number }; // its middle and half its size, with the glass round it, and from how far off it is taken hold of
  let holds: Hold[] = [], held_: Hold | null = null, grip = 0, pressed = 0, shape = [0, 0, 0, 0, 0], pace_ = [0, 0, 0, 0, 0]; // `shape` is the glass as it is now: its middle, half its size and its corners, and `pace_` how fast each of those is changing
  let leap: { from: number; to: number; start: number; back?: boolean; top?: number } | null = null; // going straight from one place to another, past those between. `back` plays it backwards, from `to` to `from`, and `top` is where the page is scrolled to once it is there
  let now_: View | null = null; // what is on screen

  const rect = (el: HTMLElement): Rect => {
    const a = el.getBoundingClientRect(), b = space.getBoundingClientRect();
    return [(a.left - b.left + a.width / 2) / H, (a.top - b.top + a.height / 2) / H, a.width / 2 / H, a.height / 2 / H];
  };
  const resize = () => lens?.size(W, space.offsetHeight, H, Math.min(devicePixelRatio, 2) * sharp);
  function measure() {
    const keep = W ? at : -1, into = Math.max(0, scrollY - H * SCREENS * (n + 1)); // how far down the list
    W = innerWidth;
    H = screen.offsetHeight;
    narrow = W < 800 || W < H;
    list.style.marginTop = `${H * SCREENS * (n + 1) - space.offsetHeight}px`;
    resize();
    rects = pics.map(rect);
    const bar = header.getBoundingClientRect().top; // it can be out of sight just now
    const m = menu.getBoundingClientRect(), me = header.querySelector<HTMLElement>(".me")!.getBoundingClientRect();
    glass = [[(m.left + m.width / 2) / H, (m.top - bar + m.height / 2) / H, m.width / 2 / H, m.height / 2 / H]]; // the name has none: it is written on the wall
    signed = [(me.left + me.width / 2) / H, (me.top - bar + me.height / 2) / H];
    const top_ = space.getBoundingClientRect().top, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    held_?.el.classList.remove("lit");
    held_ = null;
    holds = [...space.querySelectorAll<HTMLElement>(".under a"), ...menu.querySelectorAll<HTMLElement>("a")].filter((el) => el.offsetWidth).map((el) => {
      const b = el.getBoundingClientRect(), x = b.left + b.width / 2, link = menu.contains(el), half = menu.offsetHeight / 2;
      // round the button at the end the glass lies as far out at the sides as above and below
      if (link) return { el, x, y: b.top - bar + b.height / 2, w: el.matches(".cta") ? b.width / 2 + half - b.height / 2 : b.width / 2 - parseFloat(getComputedStyle(el).paddingLeft) + rem * 0.8125, h: half, round: 9, reach: 18 };
      return { el, x, y: b.top - top_ + b.height / 2, w: b.width / 2 + PAD, h: b.height / 2 + PAD, round: 7 + PAD, reach: 4 };
    });
    // The drum fills the window; its middle is between the menu and the name.
    const top = header.offsetHeight / H, bottom = h1.offsetTop / H, wide = W / H;
    orbit = [wide / 2, top + (bottom - top) * 0.48, narrow ? 0.26 : Math.max(0.26, wide * 0.19)];
    const text = hello.querySelector(".under")!.getBoundingClientRect().top - space.getBoundingClientRect().top;
    under = [text / H - 0.03, text / H + 0.01];
    const b = narrow ? 0.036 : 0.056;
    bud = [wide / 2, 1 - b * (narrow ? 1.5 : 1.75), b, 0];
    Object.assign(drop.style, { left: `${(bud[0] - b) * H}px`, top: `${(bud[1] - b) * H}px`, width: `${b * 2 * H}px`, height: `${b * 2 * H}px` });
    const { canvas: name, pad } = writeName(h1, Math.min(devicePixelRatio, 2)), [x, y, w, h] = rect(h1), named: Rect = [x, y, w + pad / H, h + pad / H];
    lens?.name(name, named);
    layers?.measure(W, H, rects, orbit, named, name);
    if (keep >= 0) scrollTo({ top: (into ? n + 1 : keep) * H * SCREENS + into, behavior: "instant" });
    frames = 0;
    kick();
  }

  /** Goes over to page elements, from the start or as soon as the shader turns out to be too much. */
  async function lighten() {
    if (leaving) return;
    leaving = true;
    const { pictures, slots } = pick(projects), next = makeLayers(space, projects, room, pictures, slots, Math.round(scrollY / innerHeight / SCREENS));
    const full = cover(next.made, [detail(), 256, 1024], projects, () => space.isConnected).all;
    const enter = () => {
      swap = null;
      layers = next;
      layers.begin(spin);
      next.made.then(() => setTimeout(unkeep, 600));
      old = lens; // blends into the new one
      setTimeout(() => { end(old); old = null; }, 400);
      lens = null;
      measure();
    };
    if (!lens) { enter(); await full; if (space.isConnected) measure(); return; }
    await full; // the shader's picture stays until the other is complete and nothing is moving
    if (!space.isConnected) return next.stop();
    if (lens) swap = enter; else enter();
  }

  /** What the pointer is on, or near enough to. What is held already is let go of only further out, so a hand that wavers doesn't drop it. */
  function aim(x: number, y: number) {
    let best: Hold | null = null, least = Infinity;
    for (const h of holds) {
      const far = Math.max(Math.abs(x - h.x) - h.w, Math.abs(y - h.y) - h.h);
      if (far < least && far < h.reach + (h === held_ ? 12 : 0)) { best = h; least = far; }
    }
    return best;
  }

  /** The glass takes hold of the button under the pointer: it flows into that shape, straight on to the next one, and back into a drop when the pointer leaves. It always goes on from the shape and the speed it has, so it never jumps. Says how firmly it holds. */
  function gripped(dt: number, can: boolean, [x, y, r]: number[]) {
    const px = (pointer.tx + 0.5) * W, py = (pointer.ty + 0.5) * H, on = can && hand === 1 ? aim(px, py) : null, free = [x * H, y * H, r * H, r * H, r * H];
    if (on !== held_) { held_?.el.classList.remove("lit"); on?.el.classList.add("lit"); held_ = on; }
    grip = clamp(grip + (on ? dt / 150 : -dt / 260));
    ring.hidden = !grip;
    if (!grip) { shape = free; pace_.fill(0); return 0; }
    pressed += ((on?.el.matches(":active") ? 1 : 0) - pressed) * (1 - Math.exp(-dt / 50));
    const lean = still ? 0 : 0.06, give = pressed * 3, want = on ? [on.x + (px - on.x) * lean, on.y + (py - on.y) * lean, on.w - give, on.h - give, on.round] : free;
    const t = dt / 1000, k = on ? 22 : 18 + 70 * (1 - grip) ** 2, fade = Math.exp(-k * t); // a spring that doesn't swing past, and has caught up with the pointer by the time it has let go
    shape = shape.map((v, i) => {
      const off = v - want[i], push = (pace_[i] + k * off) * t;
      pace_[i] = (pace_[i] - k * push) * fade;
      return want[i] + (off + push) * fade;
    });
    const [cx, cy, w, h, round] = shape;
    Object.assign(ring.style, { width: `${(w * 2).toFixed(1)}px`, height: `${(h * 2).toFixed(1)}px`, borderRadius: `${round.toFixed(1)}px`, transform: `translate(${(cx - w).toFixed(1)}px, ${(cy - h).toFixed(1)}px)`, opacity: smooth(grip * 1.6).toFixed(3) });
    return grip;
  }

  function draw(now: number) {
    if (passing.now) { ring.hidden = !(grip = 0); header.classList.toggle("away", scrollY > H * SCREENS * 0.4); }
    if (passing.now && (layers || passing.all)) { last = now; raf = requestAnimationFrame(draw); return; }
    if (layers && now - last < QUICK) { raf = requestAnimationFrame(draw); return; }
    const gap = last ? now - last : 16, dt = clamp(gap, 1, 64);
    last = now;
    if (leap && now - leap.start >= LEAP) {
      if (leap.top !== undefined) scrollTo({ top: leap.top, behavior: "instant" });
      leap = null;
      frames = 0; // be there already
    }
    const goal = clamp(scrollY / (H * SCREENS), 0, n + 1);
    const before = at;
    if (frames++ < 3 || leap) at = goal; // arriving on the page, be there already
    at += (goal - at) * (1 - Math.exp(-dt / 90));
    if (Math.abs(goal - at) < 0.0002) at = goal;
    if (at === goal && !leap) swap?.();
    speed += (clamp((Math.abs(at - before) / dt) * 700) - speed) * (1 - Math.exp(-dt / 120));
    for (const k of ["x", "y"] as const) {
      pointer[k] += (pointer[`t${k}`] - pointer[k]) * (1 - Math.exp(-dt / 160));
      if (Math.abs(pointer[`t${k}`] - pointer[k]) < 0.0002) pointer[k] = pointer[`t${k}`];
    }
    if (touched && hand < 1) hand = Math.min(1, hand + (1.004 - hand) * (1 - Math.exp(-dt / 110)));
    const late = opening && !still ? Math.pow(1 - clamp((now - opening) / 2600), 3) : 0;
    time += (dt / 1000) * (still ? 0.5 : 1);

    // Near a stop you are in that place, with its own gateway closed.
    const gone_ = leap ? clamp((now - leap.start) / LEAP) : 0, spot = leap ? leap.from + (leap.back ? 1 - gone_ : gone_) : at, step = Math.floor(spot + 0.12), over_ = leap && step > leap.from;
    const i = over_ ? leap!.to : step, to = leap && !over_ ? leap.to : Math.min(i + 1, n + 1), ends = i % (n + 1) === 0, e = over_ || i > n ? 0 : smooth((spot - i - 0.12) / 0.76);
    const turn = still ? 0.03 : 0.06 + speed * 0.5 + late * 2.2;
    spin = layers ? layers.turn(turn, dt / 1000) : spin + (dt / 1000) * turn;
    if (i !== place) grown = e > 0 ? 1 : 0;
    grown += (1 - grown) * (1 - Math.exp(-dt / 260));
    const wide = W / H, far = Math.hypot(wide, 1) * 1.9, t = smooth(e * 1.5);
    // On the opening the drop is under the pointer, or drifts by itself. Behind the list, whose cards cover the wall, there is none.
    const alone = i ? [wide / 2, 0.5, 0] : [orbit[0] + Math.sin(time * 0.37) * 0.2 * wide, orbit[1] + Math.sin(time * 0.53) * 0.06, (narrow ? 0.125 : 0.17) * (1 - late)];
    // Over the text under the name it shrinks to a bead: the words stay clear and the pointer never goes.
    const y = mix(alone[1], pointer.ty + 0.5, hand), bead = i ? 0 : smooth((y - under[0]) / (under[1] - under[0]));
    const loose = [mix(alone[0], (pointer.tx + 0.5) * wide, hand), y, alone[2] * mix(1, 0.1, bead)];
    const hold = gripped(dt, i === 0 && e === 0 && !leap && !passing.now, loose), free = hold ? [shape[0] / H, shape[1] / H, shape[2] / H] : loose; // the drop stays with its other shape while the one turns into the other
    const rest = ends ? free : bud, close = i ? Math.max(grown, smooth(e * 6)) * (leap ? 1 : smooth((at - i + 0.12) / 0.1)) : 1;
    const r = Math.exp(mix(Math.log(Math.max(rest[2] * close, 0.0002)), Math.log(far), e));
    const gone = still ? 1 - smooth((spot - i) / 0.12) : 1, over = still && e > 0; // standing still, the drop leaves before the next place fades in
    const past = !leap && scrollY > H * SCREENS * (n + 1) + 8; // the list scrolls under the header, which comes and goes there and has glass of its own
    const view: View = now_ = {
      from: i, to, drop: [mix(rest[0], wide / 2, t), mix(rest[1], 0.5, t), over ? far : still ? Math.max(rest[2] * close * gone, 0.0002) : r], open: over ? 1 : e, fade: over ? e : 1,
      orbit: [orbit[0], orbit[1], orbit[2] * (1 + (still || layers ? 0 : e * 1.6))],
      spin, time, pointer: still || layers ? [0, 0] : [pointer.x, pointer.y], arrive: late, speed: ends || still ? 0 : speed, clear: hold, ghost: 1 - smooth(hold * 1.6), rects, glass: past ? [NONE] : glass,
    };
    // The name in the header is written in the colour of the room it lies on, the next one's as soon as the glass has opened over it.
    const [dx, dy, dr] = view.drop, fade = view.fade ?? 1, ink = inks[(fade < 1 ? fade > 0.5 : view.open > 0 && Math.hypot(signed[0] - dx, signed[1] - dy) < dr) ? view.to : view.from];
    if (ink !== header.style.getPropertyValue("--bar-ink")) header.style.setProperty("--bar-ink", ink);
    const round = Math.round(spot), here = leap && round > leap.from ? leap.to : round, near = Math.abs(spot - round);
    if (ready) layers ? layers.draw(view, near, (ends ? alone : bud)[2]) : lens?.draw(view);
    old?.draw(view);

    const shown = 1 - smooth((near - 0.05) / 0.2);
    stops.forEach((stop, k) => {
      const on = k + 1 === here;
      stop.classList.toggle("on", on && near < 0.25);
      words[k].style.opacity = on ? shown.toFixed(3) : "0";
    });
    hello.style.opacity = here ? "0" : (1 - smooth((spot - 0.1) / 0.22)).toFixed(3);
    const there = leap?.to === n + 1 ? smooth((spot - leap.from - 0.45) / 0.5) : smooth((at - n - 0.5) / 0.4);
    list.style.opacity = there.toFixed(3);
    list.style.transform = leap ? `translateY(${((1 - there) * 7).toFixed(2)}vh)` : "";
    space.classList.toggle("held", hand === 1 && i === 0 && e === 0 && !!(lens || layers)); // the glass is the pointer now
    if (frames === 1) { if (projects[i - 1]?.slug !== was?.slug) was?.light.remove(); if (!ends) wall?.light.remove(); } // it came back somewhere else
    if (i !== place || frames < 4) {
      const next = projects[i];
      drop.hidden = ends;
      drop.href = next ? `#${next.slug}` : "#projects";
      drop.setAttribute("aria-label", next ? `Next: ${next.name}` : "All projects");
      place = i;
    }
    const inside = e > 0.5 ? to : i;
    document.documentElement.style.backgroundColor = grounds[inside]; // Safari's toolbars take it
    header.classList.toggle("away", spot > 0.4);
    header.classList.toggle("over", !!layers || now - shown_ < 450);
    header.classList.toggle("past", past);
    header.classList.toggle("holding", i === 0 && e === 0 && !leap && !!(lens || layers)); // here the drop itself takes hold of the links

    if (opening && now - opening > 2600) opening = 0;
    // Too slow: with a mouse it goes over to page elements. A touch screen, which has pixels to spare, gets a slightly coarser picture, and so does Safari, where the page elements haven't been tried.
    // If that doesn't help, the device is holding the pace down to save its battery, so the picture goes back.
    if (ready && lens && !leaving && !capped && frames > 20 && gap < 200) {
      pace.push(gap);
      if (pace.length === 45) {
        const middle = pace.sort((a, b) => a - b)[22];
        pace.length = 0;
        if (sharp < 1) { capped = true; if (middle > slow * 0.92) { sharp = 1; resize(); } }
        else if (middle > 21 && !spare) lighten();
        else if (middle > 21) { slow = middle; sharp = 0.7; resize(); }
      }
    }
    raf = requestAnimationFrame(draw);
  }
  const kick = () => { raf ||= requestAnimationFrame(draw); };

  const goTo = (i: number, behavior: ScrollBehavior) => scrollTo({ top: (i + 1) * H * SCREENS, behavior });
  /** Straight to the list, through one opening of the glass, wherever you are. */
  const toList = () => {
    const from = Math.round(at);
    if (from <= n && ready) leap = { from, to: n + 1, start: performance.now() };
    opening = 0;
    goTo(n, "instant");
    kick();
  };
  /** Back to the opening in one move: the glass closes over where you are, and the wall is round it again. The list waits where it is until then. */
  const toTop = () => {
    const to = Math.round(at);
    if (to && ready) { leap = { from: 0, to, start: performance.now(), back: true, top: 0 }; kick(); }
    else scrollTo({ top: 0, behavior: "instant" });
  };
  // Nobody is left halfway through: once the scrolling stops, it carries on to the next place that way.
  const settle = () => {
    const tops = Array.from({ length: n + 2 }, (_, i) => i * H * SCREENS);
    const i = tops.findIndex((top, k) => scrollY >= top && scrollY < tops[k + 1]);
    if (held || leap || i < 0) return;
    const part = (scrollY - tops[i]) / (tops[i + 1] - tops[i]);
    if (part > 0.1 && part < 0.9) scrollTo({ top: tops[way ? (way > 0 ? i + 1 : i) : Math.round(part) + i], behavior: "smooth" });
  };
  const wait = () => { clearTimeout(pause); pause = window.setTimeout(settle, 140); };
  const scrolled = () => {
    way = Math.sign(scrollY - from) || way;
    from = scrollY;
    // A jump past several places, such as the browser's Back button, is one move too.
    const here = Math.round(at), to = Math.round(clamp(scrollY / (H * SCREENS), 0, n + 1));
    if (ready && !leap && !passing.now && frames > 3 && Math.abs(to - at) > 1.4) leap = { from: Math.min(here, to), to: Math.max(here, to), start: performance.now(), back: to < here };
    wait();
    kick();
  };
  const touch = (e: TouchEvent) => { held = e.touches.length > 0; wait(); };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    pointer.tx = e.clientX / W - 0.5;
    pointer.ty = e.clientY / H - 0.5;
    if (!touched) Object.assign(pointer, { x: pointer.tx, y: pointer.ty });
    touched = true;
  };
  // Tabbing to a project goes there.
  const focus = (e: FocusEvent) => {
    const i = stops.findIndex((s) => s.contains(e.target as Node));
    if (i >= 0 && (e.target as Element).matches(":focus-visible") && Math.abs(at - i - 1) > 0.2) goTo(i, "instant");
  };
  const next = (e: MouseEvent) => { e.preventDefault(); goTo(place, "smooth"); };
  // If the graphics chip takes the picture away, the page elements take over. They see to their own canvases.
  const lost = () => { if (layers) return; canvas.style.visibility = "hidden"; lens = null; lighten(); };

  /** A place by itself, without the glass and the words. */
  const placed = (i: number): View => ({ ...now_!, from: i, to: i, open: 0, fade: 1, drop: [0, 0, 0.0001], rects: rects.map(([x, y, w, h]) => [x, y, -w, h]), glass: [NONE] });
  const lit = (v: View) => (layers ? layers.light(v) : lens && (lens.draw(v, true), canvas));
  const seen = () => {
    if (!ready || !now_ || !(layers ? layers.hung() : lens?.has(n))) return;
    const light = lit({ ...placed(n + 1), orbit: front(W / H) });
    if (light?.width) dim = { light: small(light), time: spin / DRIFT };
    if (layers) lit(placed(place)); else lens?.draw(now_, true); // and back to what it was
  };
  see = seen;

  (async () => {
    await null; // until the scrolling has been put back
    while (passing.now && scrollY > innerHeight / 2 && space.isConnected) await new Promise(requestAnimationFrame); // coming back to a project, its page goes away first
    const listed = () => space.isConnected && scrollY > H * SCREENS * (n + 0.9);
    const chip = hasChip();
    if (!chip && listed()) await quiet(750, listed); // coming to the list, the cards are first
    if (!space.isConnected) return;
    const made = chip ? makeLens(canvas, { grounds: projects.map((p) => p.look.ground), room }) : null;
    const { pictures, slots } = pick(projects), wall = made && cover(made.then((l) => [l]), [detail()], projects, () => space.isConnected);
    await Promise.all([document.fonts.ready, wall ? (scrollY > H / 2 && !listed() ? wall.all : wall.front) : Promise.all([...new Set(slots)].map((k) => load(`${pictures[k].name}-small`)))]);
    lens = made && (await made);
    if (!space.isConnected) return void end(lens);
    if (!lens) lighten();
    measure();
    if (opening) opening = performance.now();
    ready = true;
    shown_ = performance.now();
    space.classList.add("ready");
    if (lens) setTimeout(unkeep, 600);
    await wall?.all;
    await new Promise((r) => setTimeout(r, 2800)); // the rooms' own pictures come in at full size once the opening has played
    if (lens) for (const [i, p] of projects.entries()) { const image = await load(p.picture.name); if (image && space.isConnected) lens?.picture(i, image); }
  })();

  document.body.append(ring);
  measure();
  const resized = new ResizeObserver(() => { if (innerWidth !== W || screen.offsetHeight !== H) measure(); });
  resized.observe(space);
  canvas.addEventListener("webglcontextlost", lost);
  addEventListener("scroll", scrolled, { passive: true });
  for (const type of TOUCHES) addEventListener(type, touch, { passive: true });
  addEventListener("pointermove", move, { passive: true });
  space.addEventListener("focusin", focus);
  drop.addEventListener("click", next);
  return {
    goTo, toList, toTop,
    /** The light of the project it stands at, as it is now, and how its picture is turned. passage.tsx goes on from there. */
    now() {
      const light = ready && now_ && place > 0 && place <= n && lit(placed(place)), copy = light && light.width ? small(light) : undefined;
      if (now_) lens?.draw(now_, true); // and back to what it was
      return { light: copy, tilt: now_ ? tilt(now_.pointer, time, H) : "none", same: !!layers };
    },
    open() { opening = performance.now(); },
    stop() {
      // At a project, its page goes on with the light as it is now.
      seen();
      see = null;
      if (ready && now_ && place > 0 && place <= n && !leap) {
        const from = lit(placed(place));
        if (from?.width) keep(from, projects[place - 1].slug, time);
      }
      unkeep();
      ring.remove();
      held_?.el.classList.remove("lit");
      cancelAnimationFrame(raf);
      resized.disconnect();
      clearTimeout(pause);
      canvas.removeEventListener("webglcontextlost", lost);
      end(lens);
      layers?.stop();
      removeEventListener("scroll", scrolled);
      for (const type of TOUCHES) removeEventListener(type, touch);
      removeEventListener("pointermove", move);
      document.documentElement.style.backgroundColor = "";
      header.classList.remove("away", "over", "past", "holding");
      header.style.removeProperty("--bar-ink");
    },
  };
}
