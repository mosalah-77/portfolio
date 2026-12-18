import { projects, honeypotSession } from "../content";
import { themes, type ProjectId } from "../themes";
import { backdrops, type Box } from "./backdrops";
import { makeBoard, type Board } from "./board";
import { createGround } from "./ground";
import { bezier, clamp, ease, hasMouse, mix, prefersStill, rgb, sheet, span, type RGB } from "./math";

// The front page in motion. React writes the markup (components/front.tsx) and this moves it.
//
// The page is a row of stops, each most of a screen of scrolling apart: the front, then on a wide screen the stack of
// project sheets pulled apart, then one scene per project, then the closing section, which scrolls normally.
// `cur` is where we are: -1 is the front, 0 the first project. Everything on the stage is placed from it, so scrolling
// back plays the same moves in reverse.

const N = projects.length;
const STOP = 0.9; // how far apart the stops are, in screens
const WIPED = 0.9; // a scene has covered the last one at this much of the move, so no sliver shows while the move settles
const TOUR_STOP = 10500;
const REST: RGB = [122, 168, 240]; // the ground's lines when no project is pointed at
const glide = bezier(0.4, 0, 0.14, 1);

export type Stage = {
  /** Glides to a project, or with `jump` is simply there. */
  goTo(i: number, jump?: boolean): void;
  toTop(jump?: boolean): void;
  toContact(jump?: boolean): void;
  /** Where project `i`'s screen is, and its size as a share of the window's width. */
  screen(i: number): { x: number; y: number; scale: number };
  /** Stops the stage while a page covers it. */
  cover(on: boolean): void;
  focus(i: number): void;
  destroy(): void;
};

type Options = { open(i: number): void; theme(id: ProjectId | null): void };
type Placing = { x: number; y: number; sc: number };
type Fan = Placing & { dx: number; dy: number; dz: number; ry: number };
type Apart = Placing & { dy: number; rx: number; rz: number; leadX: number; leadY: number };

export function createStage(front: HTMLElement, { open, theme }: Options): Stage {
  const still = prefersStill();
  const mouse = hasMouse();
  const ended = new AbortController();
  const on = <K extends keyof HTMLElementEventMap>(target: EventTarget, type: K, run: (e: HTMLElementEventMap[K]) => void, options?: AddEventListenerOptions) =>
    target.addEventListener(type, run as EventListener, { ...options, signal: ended.signal });
  const one = <T extends Element = HTMLElement>(sel: string, from: ParentNode = front) => from.querySelector<T>(sel)!;
  const all = <T extends Element = HTMLElement>(sel: string, from: ParentNode = front) => [...from.querySelectorAll<T>(sel)];

  const track = one(".track"), stage = one(".stage"), home = one(".home"), name = one(".name"), intro = one(".intro"), index = one(".index"), picked = one(".picked-line");
  const closing = one(".closing"), leaders = one<SVGElement>(".leaders"), snaps = all(".snap");
  const homeBits = [intro, index, one(".home-foot"), one(".home-links")];
  const rows = all("a", index);
  const scenes = all(".scene:not(.home)").map((el) => ({ el, words: one(".words", el), title: one(".title", el), backdrop: one<HTMLCanvasElement>(".backdrop", el), rail: all(".rail b", el) }));
  const sheets = all(".card").map((card) => ({ card, layer: card.parentElement!, shot: one(".shot", card), faces: [card, ...all(".edge", card)], image: card.querySelector<HTMLElement>(".shot > img, .shot > .trio"), video: card.querySelector("video"), tint: "", shade: "" }));
  const lines = all<SVGGElement>("g", leaders).map((g) => ({ path: one<SVGPathElement>("path", g), dot: one<SVGRectElement>("rect", g) }));
  let board: Board | null = null; // the agent's screen on its sheet. A phone has a picture there instead
  const typed = one(".typed");
  const ground = createGround(one<HTMLCanvasElement>(".home > .backdrop"));

  // ---- layout ----

  let S = { W: 1, H: 1, cardW: 1, cardH: 1, gap: 1, cx: 1, cy: 1, phone: false };
  let fan: Fan | null = null; // where the stack stands on the front page
  let apart: Apart | null = null; // where its sheets hang once it is pulled apart
  let pull = 0; // stops spent pulling the stack apart: one where the list and the stack sit side by side, none on a phone
  let words: Box[] = [];
  let corner = { y: 0, scale: 1 }; // the large name, once it has travelled to the corner

  const stop = () => front.clientHeight * STOP;
  const topOf = (i: number) => (i + 1 + pull) * stop();
  const lastTop = () => (N + pull) * stop();

  function measure() {
    const W = stage.clientWidth, H = stage.clientHeight, phone = W < 800, gutter = clamp(W * 0.03, 18, 44);
    let cardW = phone ? W * 0.84 : W * 0.5;
    let cardH = phone ? cardW * 0.625 : Math.min((cardW * H) / W, cardW * 0.78);
    if (!phone && cardH > H - 190) { cardH = H - 190; cardW = (cardH * W) / H; }
    const cx = phone ? W / 2 : W - gutter - W * 0.05 - cardW / 2;
    const cy = phone ? 64 + cardH / 2 : H / 2 - 2;
    const wordsW = phone ? W - 2 * gutter : cx - cardW / 2 - gutter - W * 0.045;
    const wordsY = 64 + cardH + 20;
    S = { W, H, cardW, cardH, gap: W * 0.05, cx, cy, phone };
    stage.classList.toggle("phone", phone);
    stage.classList.toggle("short", !phone && H < 780);
    const px = { "--card-w": cardW, "--card-h": cardH, "--card-x": cx - cardW / 2, "--card-y": cy - cardH / 2, "--card-mid": cx, "--words-w": wordsW, "--words-y": wordsY, "--mini-w": W, "--mini-h": (W * cardH) / cardW };
    for (const [k, v] of Object.entries(px)) stage.style.setProperty(k, `${v}px`);
    stage.style.setProperty("--mini-scale", String(cardW / W));

    // A scene's words always fit between the name at the top and the hint at the bottom: the title gives way first, then the facts.
    // Every scene is changed, then every scene is read: in turns, each read would lay the whole page out again.
    const room = phone ? H - wordsY - 30 : H - 128;
    scenes.forEach((s) => { s.words.classList.remove("tight"); s.title.style.fontSize = "100px"; s.words.style.bottom = "auto"; });
    const sizes = scenes.map((s, i) => Math.min((100 * wordsW) / Math.max(...all(".title-line > span", s.title).map((l) => l.offsetWidth)), (H * (phone ? 0.17 : 0.44)) / projects[i].lines.length));
    scenes.forEach((s, i) => { s.title.style.fontSize = `${sizes[i]}px`; });
    for (let n = 0; n < 16; n++) {
      const over = scenes.map((s) => s.words.offsetHeight > room);
      if (!over.includes(true)) break;
      scenes.forEach((s, i) => {
        if (!over[i]) return;
        if (n === 7) s.words.classList.add("tight");
        s.title.style.fontSize = `${(sizes[i] *= 0.94)}px`;
      });
    }
    scenes.forEach((s) => { s.words.style.bottom = ""; });

    // The name runs from margin to margin. If the list would reach the sentence under it, the name moves up.
    name.style.fontSize = "100px";
    const size = Math.min((100 * (W - 2 * gutter)) / name.offsetWidth, H * 0.185);
    name.style.fontSize = `${size}px`;
    let top = H * (phone ? 0.15 : 0.145);
    const place = () => {
      stage.style.setProperty("--name-y", `${top}px`);
      stage.style.setProperty("--intro-y", `${top + size * 1.18 + (phone ? 10 : 22)}px`);
    };
    place();
    const over = intro.offsetTop + intro.offsetHeight + (phone ? 20 : 36) - index.offsetTop;
    if (over > 0) { top = Math.max(58, top - over); place(); }
    corner = { y: 24.8 - top, scale: 14 / size };

    const under = intro.offsetTop + intro.offsetHeight;
    if (phone) {
      // the stack goes in the gap between the sentence and the list, if there is one
      const a = under + 22, b = index.offsetTop - 22, dx = W * 0.05, dy = 13, sc = Math.min(0.62, (b - a - 4 * dy) / cardH, (W * 0.8 - 4 * dx) / cardW);
      fan = sc < 0.3 ? null : { x: -W * 0.02, y: (a + b) / 2 - cy, dx, dy, dz: 60, ry: -20, sc };
    } else fan = { x: W * 0.785 - cx, y: H * 0.1, dx: W * 0.052, dy: H * 0.037, dz: 100, ry: -28, sc: 0.78 };

    const want = fan && !phone && !still ? 1 : 0;
    if (want !== pull) {
      const was = curAt(front.scrollTop);
      pull = want;
      if (was > -1) front.scrollTop = topOf(Math.round(was));
    }
    track.style.height = `calc(var(--screen) * ${1 + STOP * (N + pull)})`;
    snaps.forEach((s, i) => { s.hidden = i > N + pull; });
    curAt(front.scrollTop);
    if (!busy()) { opened = openGoal; cur = target; }

    if (pull) {
      // five sheets lying flat, one above the other, in the room between the name and the foot of the page
      const rx = 62, rz = -30, rad = Math.PI / 180, cosZ = Math.cos(rz * rad), sinZ = Math.sin(rz * rad), cosX = Math.cos(rx * rad);
      const from = top + size * 1.08 + 24, to = H - 80, tall = (cardW * Math.abs(sinZ) + cardH * Math.abs(cosZ)) * cosX, sc = Math.min(0.42, (to - from) / 3.76 / tall);
      apart = { x: W * 0.725 - cx, y: (from + to) / 2 - cy, dy: tall * sc * 0.69, sc, rx, rz, leadX: ((-cardW / 2) * cosZ + (cardH / 2) * sinZ) * sc, leadY: ((-cardW / 2) * sinZ - (cardH / 2) * cosZ) * cosX * sc };
    } else apart = null;

    words = scenes.map(({ words: w }) => {
      const a = w.firstElementChild as HTMLElement, z = w.lastElementChild as HTMLElement;
      return [w.offsetLeft - 16, w.offsetTop + a.offsetTop - 12, w.offsetWidth + 32, z.offsetTop + z.offsetHeight - a.offsetTop + 28];
    });
    if (!phone) (board ??= makeBoard(one(".mini .fit"), false)).layout();
    layLeaders();
    const f = fan ?? { x: 0, y: (under + index.offsetTop) / 2 - cy, dx: 0, sc: 0.3 };
    ground.lay({
      width: W, height: H, phone, still,
      stack: { x: cx + f.x, foot: cy + f.y + (cardH * f.sc) / 2 + (phone ? 8 : H * 0.045), step: f.dx },
      apart: apart ? { x: cx + apart.x } : undefined,
      words: { right: index.offsetLeft + index.offsetWidth, top: index.offsetTop, bottom: under },
    });
  }

  /** The lines that run from each row of the list to its sheet once the stack is apart. */
  function layLeaders() {
    drawn.open = -1;
    if (!apart) { leaders.style.visibility = "hidden"; return; }
    const { x, y, dy, leadX, leadY } = apart, from = index.offsetLeft + index.offsetWidth + 14;
    leaders.setAttribute("viewBox", `0 0 ${S.W} ${S.H}`);
    lines.forEach(({ path, dot }, i) => {
      const row = rows[i].parentElement!, y1 = Math.round(index.offsetTop + row.offsetTop + row.offsetHeight / 2) + 0.5;
      const x2 = Math.round(S.cx + x + leadX - 16), y2 = Math.round(S.cy + y + (i - 2) * dy + leadY) + 0.5;
      path.setAttribute("d", `M${from} ${y1}H${from + 30}L${x2 - 34} ${y2}H${x2}`);
      dot.setAttribute("x", String(x2));
      dot.setAttribute("y", String(y2 - 3.5));
    });
  }

  // ---- where we are ----

  let cur = -1, target = -1; // the page chases `target`, so a scroll that jumps still moves smoothly
  let opened = 0, openGoal = 0; // how far the stack has been pulled apart
  let flight: { from: number; to: number; start: number; length: number } | null = null; // a glide to a stop
  let want: number | null = null, pos = 0, speed = 0, held = false; // a trackpad push: the page follows the fingers on a spring
  let leaping = false;
  let covered = false;
  let focusNext = -1;
  let hand = { x: 0, y: 0, toX: 0, toY: 0 }; // the pointer, -1 to 1 across the stage, eased
  let light: [number, number] = [0.7, 0.5], lightTo: [number, number] = [0.7, 0.5];
  let hot = -1, lead = -1, turn = 0, turnGoal = 0; // the project pointed at, the one leading the stack, and how far the stack has turned
  let landedAt = -1;
  const faded = Array(N).fill(0), lifted = Array(N).fill(0), landed = Array(N).fill(false);
  const drawn = { open: -1, words: -1, hot: -2 };
  let dealt = 0, raf = 0, last = 0, seen = 0, at: ProjectId | null | undefined;

  const busy = () => !!flight || want !== null;
  function curAt(top: number) {
    const s = top / stop();
    openGoal = pull ? clamp(s) : 0;
    target = clamp(s - 1 - pull, -1, N - 1);
    return target;
  }
  /** Scrolls the page ourselves, so the scroll event that follows is not taken for the visitor's. */
  const scrollTo = (top: number) => { front.scrollTop = seen = top; curAt(top); cur = target; opened = openGoal; };
  const kick = () => { raf ||= requestAnimationFrame(frame); if (!bg) bg = requestAnimationFrame(paint); };

  function jumpTo(top: number) {
    flight = want = null;
    held = false;
    hand = { x: 0, y: 0, toX: 0, toY: 0 };
    scrollTo(Math.round(top));
    cancelAnimationFrame(raf);
    frame(performance.now());
  }
  function glideTo(top: number) {
    want = null;
    held = false;
    top = Math.round(top);
    const from = front.scrollTop, far = Math.abs(top - from);
    if (far < 1) return;
    if (still) return jumpTo(top);
    if (far > stop() * (pull && Math.min(top, from) < 1 ? 2.5 : 1.5)) return leap(top);
    if (!mouse) return front.scrollTo({ top, behavior: "smooth" });
    flight = { from, to: top, start: performance.now(), length: 600 + 180 * Math.min(3, far / stop()) };
    kick();
  }
  /** A jump of more than one project dips the page to its ground colour and glides only the last stretch, so it never flies past every project on the way. */
  function leap(top: number) {
    if (leaping) return;
    leaping = true;
    const near = top - Math.sign(top - front.scrollTop) * stop() * 0.6;
    const out = front.animate({ opacity: [1, 0] }, { duration: 170, easing: "ease-in", fill: "forwards" });
    out.finished.then(() => {
      if (!covered) { jumpTo(near); glideTo(top); }
      const back = front.animate({ opacity: [0, 1] }, { duration: 300, easing: "ease-out" });
      out.cancel();
      return back.finished;
    }).catch(() => {}).finally(() => { leaping = false; });
  }
  const going = () => (flight ? flight.to : want ?? front.scrollTop);
  const goTo = (i: number) => glideTo(topOf(i));
  const toContact = () => glideTo(closing.offsetTop);
  function stepBy(dir: number) {
    if (leaping) return;
    const k = Math.round(going() / stop()) + dir;
    if (k > N + pull) toContact();
    else if (k >= 0) glideTo(k * stop());
  }

  // ---- every frame ----

  function frame(now: number) {
    raf = 0;
    const dt = last ? Math.min(64, now - last) : 16.7;
    last = now;
    const by = (rate: number) => 1 - Math.pow(1 - rate, dt / 16.667); // eased by time, so a 144 Hz screen moves at the same speed as a 60 Hz one
    if (flight) {
      const k = clamp((now - flight.start) / flight.length);
      scrollTo(mix(flight.from, flight.to, glide(k)));
      if (k >= 1) flight = null;
    } else if (want !== null) {
      // a damped spring, stiffer while the fingers are down. It keeps its speed when they lift, so it never stalls on the way to its stop
      const h = dt / 1000, w = held ? 34 : 12.5, f = 1 + 2 * h * w, hw = h * w * w, inv = 1 / (f + h * hw);
      pos = (f * pos + h * speed + h * hw * want) * inv;
      speed = (speed + hw * (want - pos)) * inv;
      if (!held && Math.abs(want - pos) < 0.4 && Math.abs(speed) < 6) { pos = want; want = null; speed = 0; }
      scrollTo(pos);
    } else {
      const k = still ? 1 : by(mouse ? 0.2 : 0.42);
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.0004) cur = target;
      opened += (openGoal - opened) * k;
      if (Math.abs(openGoal - opened) < 0.0004) opened = openGoal;
    }
    hand.x += (hand.toX - hand.x) * by(0.1);
    hand.y += (hand.toY - hand.y) * by(0.1);
    if (Math.abs(hand.toX - hand.x) + Math.abs(hand.toY - hand.y) < 0.002) { hand.x = hand.toX; hand.y = hand.toY; }
    if (dealt && now - dealt > 2900) dealt = 0;

    const here = Math.round(cur), left = ease(clamp(cur + 1)); // `left` is how far the front page has been left behind
    moveName(here);
    moveScenes(here);
    const turning = moveSheets(now, by, left);
    drawLeaders();
    if (at !== (at = here < 0 || front.scrollTop > lastTop() + S.H / 2 ? null : projects[here].id) && !covered) theme(at);
    playMedia(here);
    if (focusNext >= 0 && here === focusNext && cur === target) { one(".open-btn", scenes[here].el).focus({ preventScroll: true }); focusNext = -1; }

    if (busy() || opened !== openGoal || dealt || turning || cur !== target || hand.x !== hand.toX || hand.y !== hand.toY) raf ||= requestAnimationFrame(frame);
    else last = 0;
  }

  /** Setting `inert` restyles everything inside, even to the value it already has. */
  const setInert = (el: HTMLElement, on: boolean) => { if (el.inert !== on) el.inert = on; };

  // Leaving the front page its words go first, and the name is in its corner by the time the next scene reaches it.
  function moveName(here: number) {
    const t = ease(span(cur + 1, 0, 0.62)), shown = 1 - span(cur + 1, 0.02, 0.34);
    home.style.visibility = cur < 0 ? "visible" : "hidden";
    setInert(home, here !== -1);
    stage.classList.toggle("named", cur >= -0.001);
    name.style.transform = `translate3d(0, ${corner.y * t}px, 0) scale(${1 + (corner.scale - 1) * t})`;
    if (shown !== drawn.words) for (const bit of homeBits) { bit.style.opacity = String(shown); bit.style.translate = `0 ${(shown - 1) * 26}px`; }
    if (hot >= 0 && cur > -0.97) point(-1, true);
  }

  function moveScenes(here: number) {
    scenes.forEach((s, i) => {
      const come = clamp((cur - (i - 1)) / WIPED), shows = come > 0 && cur < i + 1;
      s.el.style.visibility = shows ? "visible" : "hidden";
      setInert(s.el, i !== here);
      if (!shows) return;
      s.rail.forEach((b, k) => { b.style.transform = `scaleX(${clamp(cur - (k - 1))})`; });
      const edge = 100 * (1 - come * 1.16);
      s.el.style.clipPath = come >= 1 ? "none" : `polygon(${edge}% 0, 100% 0, 100% 100%, ${edge + 16}% 100%)`;
      const go = span(cur - i, 0.02, 0.36); // a scene's words leave before the next scene's edge reaches them
      s.words.style.opacity = String(1 - go);
      s.words.style.transform = come < 1 ? `translate3d(${(1 - come) * S.W * 0.09}px, 0, 0)` : go ? `translate3d(${-go * S.W * 0.03}px, 0, 0)` : "none";
    });
  }

  function moveSheets(now: number, by: (rate: number) => number, left: number) {
    const stacked = fan ? 1 - left : 0; // 1 while the sheets stand in their stack, 0 once each is at its scene
    let moving = false;
    // Point at a project in the list and the stack turns until its sheet is at the front. Sheets that were in front go
    // round to the back, the short way. Pulled apart, the stack keeps the order of the list.
    if (!stacked) turn = turnGoal = 0;
    else if (cur <= -0.97) turnGoal = lead >= 0 && openGoal < 0.02 ? lead : 0;
    const off = ((((turnGoal - turn) % N) + N * 1.5) % N) - N / 2;
    if (still || Math.abs(off) < 0.003) turn = turnGoal;
    else { turn = (turn + off * by(0.14) + N) % N; moving = true; }
    for (let i = 0; i < N; i++) {
      const fade = stacked > 0.5 && hot >= 0 && hot !== i ? 1 : 0, lift = stacked > 0.5 && hot === i && (lead < 0 || opened > 0.5) ? 1 : 0;
      faded[i] += (fade - faded[i]) * by(0.12);
      lifted[i] += (lift - lifted[i]) * by(0.16);
      if (Math.abs(fade - faded[i]) < 0.004) faded[i] = fade; else moving = true;
      if (Math.abs(lift - lifted[i]) < 0.004) lifted[i] = lift; else moving = true;
    }
    sheets.forEach((s, i) => placeSheet(s, i, now, stacked, left));
    return moving;
  }

  function placeSheet(s: (typeof sheets)[number], i: number, now: number, stacked: number, left: number) {
    const { W, H, phone } = S, { card, layer } = s;
    const d = stacked > 0 && cur < 0 ? i : i - cur; // how far ahead its scene is: 0 is now, 1 the next
    if (d <= -1) { card.style.visibility = "hidden"; layer.style.zIndex = String(2 * i + 3); return; }
    card.style.visibility = "visible";
    let wait = 0.3 * clamp(d), x: number, y = 0, z: number, rx = 0, ry: number, rz = 0, sc = 1, alpha = 1, place = i;
    if (d >= 0) {
      const deep = Math.min(d, 1.6);
      x = d * (S.cardW + S.gap) - Math.min(1, d) * W * (phone ? 0 : 0.036);
      z = -deep * 170;
      ry = deep * 27; // turned, so the side facing the light shows how thick it is
    } else { x = d * (S.cardW + S.gap) * 0.14; z = d * 240; ry = -d * 10; } // the one being left stays put, and the next scene covers it
    if (stacked > 0 && fan) {
      place = (((i - turn) % N) + N) % N;
      if (place > N - 0.5) place -= N; // 0 is the front. A sheet going round fades out in front and in again at the back
      const u = cur + 1, behind = N - 1 - i;
      const open = apart && opened > 0 ? ease(clamp(opened * 1.36 - place * 0.09)) : 0; // the top sheet comes away first
      const held = !open || !i ? stacked : i === 1 ? 1 - ease(span(u, 0.08, 1)) : 1; // how much of its place in the stack it keeps
      const arc = open && !i ? Math.sin(Math.PI * left) : 0; // the first sheet lifts as it swings upright
      const fall = open && i > 1 ? span(u, behind * 0.05, 0.6 + behind * 0.05) : 0; // the rest drop away under it
      // on load the sheets fall onto the stack one at a time, the back one first
      const since = dealt ? now - dealt - 150 - behind * 190 - (i ? 0 : 130) : 1e4, drop = clamp(since / 440), down = drop * drop;
      const bounce = since > 440 && since < 1400 ? Math.sin((since - 440) / 75) * Math.exp((440 - since) / 170) * H * (i ? 0.012 : 0.022) : 0;
      if (dealt && drop >= 1 && !landed[i]) { landed[i] = true; ground.waveUnder(place / 4, i ? 0.13 : 0.34); }
      const to = apart ?? { ...fan, rx: 0, rz: 0 };
      const keep = (inStack: number, atScene: number) => mix(atScene, inStack, held);
      x = keep(mix(fan.x + (place - 2) * fan.dx + hand.x * (16 - place * 7), to.x, open), x);
      y = keep(mix(fan.y - (place - 2) * fan.dy + hand.y * 6, to.y + (place - 2) * to.dy, open) - lifted[i] * H * (0.028 - 0.012 * open) - (1 - down) * H * 1.15 + bounce, 0);
      z = keep(mix(-place * fan.dz, 0, open), z);
      ry = keep(mix(fan.ry + hand.x * 7, 0, open) - (1 - down) * 16, ry);
      rx = -hand.y * 4 * stacked * (1 - open) + (1 - down) * 14 + open * held * to.rx;
      rz = open * held * to.rz;
      sc = keep(mix(fan.sc, to.sc, open), 1);
      alpha = keep(place < 0 ? 1 + place * 2 : place > N - 1 ? 1 - (place - (N - 1)) * 2 : 1, 1);
      y += fall * fall * H * 1.15 - arc * H * 0.05;
      z += arc * 170;
      wait *= 1 - held;
    } else if (!fan && cur < 0) alpha = left;
    // The fade goes on the layer: opacity on the card itself would flatten it and its sides would vanish.
    layer.style.opacity = String(alpha);
    layer.style.zIndex = String(cur < 0 ? (stacked > 0 ? 30 - Math.round(place * 2) : 20 - i) : 2 * i + 3);
    const tint = wait.toFixed(3), shade = ((faded[i] * 0.24 + Math.max(0, place) * 0.07 * (1 - opened)) * stacked).toFixed(3);
    // Neither is inherited, so changing one restyles five boxes and not everything on the sheet.
    if (s.tint !== tint) { s.tint = tint; for (const f of s.faces) f.style.setProperty("--slab", tint); }
    if (s.shade !== shade) { s.shade = shade; for (const f of s.faces) f.style.setProperty("--shade", shade); }
    const tilt = !stacked && Math.abs(i - cur) < 0.5 ? 1 : 0;
    card.style.transform = still && !stacked ? `translate3d(${x}px, 0, 0)` : `translate3d(${x}px, ${y}px, ${z}px) ${rx ? `rotateX(${rx}deg) rotateZ(${rz}deg) ` : ""}rotateY(${ry + tilt * hand.x * 5}deg) rotateX(${tilt * -hand.y * 4}deg) scale(${sc})`;
    card.style.pointerEvents = alpha < 0.5 ? "none" : "";
    if (s.image) {
      const slide = `translate3d(${clamp(d, -1, 1) * -4.5}%, 0, 0)`;
      s.image.style.transform = slide;
      if (s.video && !s.image.contains(s.video)) s.video.style.transform = slide;
    }
  }

  // The leaders draw themselves out from the list as each sheet arrives at its place.
  function drawLeaders() {
    const shown = 1 - span(cur + 1, 0.02, 0.34);
    if (apart && (opened !== drawn.open || shown !== drawn.words || hot !== drawn.hot)) {
      leaders.style.visibility = opened > 0 && shown > 0 ? "visible" : "hidden";
      leaders.style.opacity = String(shown);
      lines.forEach(({ path, dot }, i) => {
        const p = clamp((opened * 1.36 - i * 0.09 - 0.5) / 0.5), dim = hot >= 0 && hot !== i ? 0.28 : 1;
        path.style.strokeDashoffset = String(1 - p);
        path.style.opacity = String(dim);
        dot.style.opacity = String(clamp((p - 0.86) / 0.14) * dim);
      });
    }
    Object.assign(drawn, { open: opened, words: shown, hot });
  }

  // ---- the ground and the scenes' backdrops ----

  let bg = 0, painted = 0, cost = 0, skipped = false;
  const tint: RGB = [...REST];
  function paint(now: number) {
    bg = 0;
    if (covered || document.hidden) { painted = 0; return; }
    if (!still) bg = requestAnimationFrame(paint);
    // While anything moves they are drawn on every frame, or they would stutter beside it. At rest about 60 times a second is plenty.
    if (!still && !raf && !ground.busy && now - painted < 15) return;
    // A computer too slow for that draws them on every second frame, so the sheets stay smooth.
    if ((skipped = cost > 5 && !skipped)) return;
    const began = performance.now();
    const dt = painted ? Math.min(64, now - painted) : 16.7, by = (rate: number) => (still ? 1 : 1 - Math.pow(1 - rate, dt / 16.667));
    painted = now;
    if (cur < 0) {
      const to = hot >= 0 ? rgb(themes[projects[hot].id].tint) : REST;
      tint.forEach((v, k) => { tint[k] = v + (to[k] - v) * by(0.06); });
      ground.draw(now, tint, opened, mouse ? light : null);
    }
    light = [mix(light[0], lightTo[0], by(0.06)), mix(light[1], lightTo[1], by(0.06))];
    projects.forEach(({ id }, i) => {
      if (cur <= i - 1 || cur >= i + 1) return;
      backdrops[id](sheet(scenes[i].backdrop, S.W, S.H), { width: S.W, height: S.H, t: still ? 0 : now / 1000, hand: light, words: words[i], ink: rgb(themes[id].ink).join(","), still });
    });
    if (agentPlays) { fitting = (fitting + dt / 15000) % 1.1; board?.play(Math.min(fitting, 0.9)); }
    cost = mix(cost, performance.now() - began, 0.1);
  }

  // ---- what plays on the sheets ----

  let playing = "", timer = 0, fitting = 0, letters = 0, agentPlays = false;
  const script = honeypotSession.seen.join("\n");
  function playMedia(here: number) {
    const state = `${here} ${covered} ${document.hidden} ${S.phone}`;
    if (state === playing) return;
    playing = state;
    const shows = (i: number) => !still && !covered && !document.hidden && here === i;
    sheets.forEach(({ card, video }, i) => {
      if (!video?.offsetWidth) return;
      if (!shows(i)) return video.pause();
      video.src ||= video.dataset.src!;
      video.play().then(() => card.classList.add("playing"), () => {}); // refused to play: the picture stays
    });
    clearInterval(timer);
    agentPlays = !S.phone && (shows(0) || shows(-1));
    if (shows(N - 1) || shows(-1))
      timer = window.setInterval(() => { letters = (letters + 2) % (script.length + 50); typed.textContent = script.slice(0, letters).split("\n").slice(-5).join("\n"); }, 90);
  }

  // ---- pointing at a project on the front page ----

  let letGo = 0;
  /** A row in the list leads the stack. Pointing at a sheet only lifts that sheet, so it never moves out from under the pointer. */
  function point(i: number, now = false, row = false) {
    clearTimeout(letGo);
    const set = () => {
      const leads = row ? i : -1;
      if (hot === i && lead === leads) return;
      hot = i;
      lead = leads;
      if (i >= 0) {
        const t = themes[projects[i].id];
        picked.textContent = projects[i].line;
        picked.style.fontFamily = t.text;
        ground.waveUnder(0, 0.12);
      }
      picked.classList.toggle("on", i >= 0);
      home.classList.toggle("picked", i >= 0);
      home.style.backgroundColor = i >= 0 ? themes[projects[i].id].flood : "";
      rows.forEach((r, k) => r.classList.toggle("hot", k === i));
      kick();
    };
    // Leaving waits a moment, so moving from one row to the next never drops to nothing in between.
    if (i < 0 && !now) letGo = window.setTimeout(set, 120);
    else set();
  }
  rows.forEach((row, i) => {
    on(row, "pointerenter", (e) => { if (e.pointerType !== "touch") point(i, false, true); });
    on(row, "focus", () => { if (row.matches(":focus-visible")) point(i, false, true); });
    on(row, "pointerleave", () => point(-1));
    on(row, "blur", () => point(-1));
  });
  sheets.forEach(({ card }, i) => {
    on(card, "pointerenter", (e) => { if (cur < -0.5 && e.pointerType !== "touch") point(i); });
    on(card, "pointerleave", () => { if (hot === i) point(-1); });
  });

  // ---- the tour ----

  const tour = one(".tour"), tourLine = one(".tour-line"), tourMarks = all(".tour-marks b"), [pause, quit] = all("button", tour);
  let touring = 0, tourAt = 0, tourTime = 0, paused = false;
  function tourShow() {
    const { id, tour: line } = projects[tourAt], t = themes[id];
    tour.style.cssText = `--tour-ink:${t.ink};--tour-ground:${t.ground};--tour-face:${t.text}`;
    if (tourLine.textContent !== line) tourLine.textContent = line;
    tourMarks.forEach((b, k) => { b.style.transform = `scaleX(${k < tourAt ? 1 : k === tourAt ? tourTime / TOUR_STOP : 0})`; });
  }
  function tourStop() {
    if (!touring) return;
    clearInterval(touring);
    touring = 0;
    stage.classList.remove("touring");
    tour.inert = true;
  }
  function tourStart() {
    tourStop();
    paused = false;
    pause.textContent = "Pause";
    tourAt = tourTime = 0;
    tour.inert = false;
    stage.classList.add("touring");
    goTo(0);
    tourShow();
    quit.focus({ preventScroll: true });
    touring = window.setInterval(() => {
      if (paused || document.hidden) return;
      tourTime += 100;
      if (tourTime >= TOUR_STOP) {
        tourTime = 0;
        if (++tourAt >= N) { tourStop(); toContact(); return; }
        goTo(tourAt);
      }
      tourShow();
    }, 100);
  }
  on(one(".tour-start"), "click", tourStart);
  on(quit, "click", tourStop);
  on(pause, "click", () => { paused = !paused; pause.textContent = paused ? "Resume" : "Pause"; });

  // ---- the visitor's hands ----

  // `data-go` is a project's number, "top" or "contact"; `data-open` is a project to open. Both sit on real links, so
  // without this, or with a modifier key held, they still lead somewhere.
  on(front, "click", (e) => {
    const link = (e.target as Element).closest<HTMLElement>("[data-go], [data-open]");
    if (!link || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const { go, open: opens } = link.dataset;
    if (opens !== undefined) {
      const i = Number(opens);
      if (link.matches(".card") && Math.round(cur) !== i) goTo(i);
      else { tourStop(); settleAt(i); open(i); }
    } else if (go === "top") glideTo(0);
    else if (go === "contact") toContact();
    else {
      goTo(Number(go));
      if (e.detail === 0) focusNext = Number(go); // chosen from the keyboard: the focus goes along
    }
  });
  /** Opening a project from anywhere but its own scene takes the stage there first. */
  const settleAt = (i: number) => {
    const top = topOf(i);
    if (flight || Math.abs(front.scrollTop - top) > 1) jumpTo(top);
  };

  on(front, "scroll", () => {
    const top = front.scrollTop;
    if (busy() || Math.abs(top - seen) < 1) return;
    seen = top;
    curAt(top);
    kick();
    if (!mouse) return;
    clearTimeout(idle);
    idle = window.setTimeout(settle, 160);
  }, { passive: true });
  let idle = 0;
  /** Anything that still scrolls the ordinary way, such as a finger on a laptop's screen, is taken to the nearest stop once it rests. */
  const settle = () => {
    const top = front.scrollTop;
    if (busy() || covered || top >= lastTop() - 2) return;
    const goal = clamp(Math.round(top / stop()), 0, N + pull) * stop();
    if (Math.abs(goal - top) > 2) glideTo(goal);
  };
  if (mouse) front.classList.add("settles");
  on(front, "touchstart", () => { flight = want = null; held = false; }, { passive: true });
  on(front, "touchmove", tourStop, { passive: true });
  on(front, "wheel", tourStop, { passive: true });

  // The wheel. A trackpad drags the page: it follows the fingers, one push moves it at most one stop, and when the
  // fingers lift it goes on to the nearest stop. A mouse wheel has no fingers to follow, so one notch is one stop.
  // A trackpad keeps sending a fading tail after the fingers lift. Only a new push counts.
  const wheel = { at: 0, size: 0, peak: 0, drops: 0, base: 0, plain: false, lock: 0, idle: 0 };
  const lift = () => {
    clearTimeout(wheel.idle);
    if (want === null || !held) return;
    held = false;
    const moved = want / stop() - wheel.base;
    want = clamp(wheel.base + (moved > 0.07 ? 1 : moved < -0.07 ? -1 : 0), 0, N + pull) * stop();
    wheel.lock = performance.now() + 220;
    kick();
  };
  if (mouse && !still)
    on(front, "wheel", (e) => {
      if (covered || e.ctrlKey) return;
      const dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 600 : 1), size = Math.abs(dy), now = e.timeStamp, step = stop(), end = lastTop(), top = front.scrollTop;
      if (size < Math.abs(e.deltaX)) return;
      const fresh = now - wheel.at > 160 || (size > wheel.size * 1.5 + 6 && now >= wheel.lock);
      wheel.at = now;
      if (fresh) { wheel.plain = !busy() && (top > end + 1 || (top >= end - 1 && dy > 0)); wheel.peak = wheel.drops = 0; }
      else if (size < wheel.size) wheel.drops++;
      else if (size > wheel.size) wheel.drops = 0;
      wheel.size = size;
      wheel.peak = Math.max(wheel.peak, size);
      // the closing section scrolls the ordinary way, and a push that began down there stops at the last project
      if (wheel.plain) { if (top <= end + 1 && dy < 0) e.preventDefault(); return; }
      e.preventDefault();
      if (leaping) return;
      const ticks = (e as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY ?? 0;
      if (e.deltaMode !== 0 || (Math.abs(ticks) >= 120 && Math.abs(ticks + dy * 3) > 2)) { // a mouse wheel
        if (fresh && now >= wheel.lock) { stepBy(dy > 0 ? 1 : -1); wheel.lock = now + 420; }
        return;
      }
      if (fresh) {
        if (flight) { pos = top; speed = 0; want = flight.to; flight = null; }
        else if (want === null) { pos = want = top; speed = 0; }
        wheel.base = clamp(Math.round(want! / step), 0, N + pull);
        held = true;
      }
      if (!held || want === null) return; // the tail of a push that has already landed
      want = clamp(want + dy * 1.2, Math.max(0, wheel.base - 1) * step, Math.min(N + pull, wheel.base + 1) * step);
      clearTimeout(wheel.idle);
      kick();
      if (wheel.peak >= 6 && wheel.drops >= 3 && size < wheel.peak * 0.6 && Math.abs(want / step - wheel.base) > 0.07) lift();
      else wheel.idle = window.setTimeout(lift, 110);
    }, { passive: false });

  on(window, "keydown", (e) => {
    if (covered || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "Escape") return tourStop();
    const control = (e.target as Element).closest?.("button, a, input, textarea, select");
    const down = ["ArrowDown", "ArrowRight", "PageDown"].includes(e.key) || (e.key === " " && !e.shiftKey && !control);
    const up = ["ArrowUp", "ArrowLeft", "PageUp"].includes(e.key) || (e.key === " " && e.shiftKey && !control);
    if (!down && !up && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    tourStop();
    const top = going(), end = lastTop(), door = closing.offsetTop, H = front.clientHeight;
    if (e.key === "Home") glideTo(0);
    else if (e.key === "End") toContact();
    else if (top > end + 1) glideTo(up ? (top > door + 1 ? Math.max(door, top - H * 0.6) : end) : top < door - 1 ? door : Math.min(front.scrollHeight - H, top + H * 0.6));
    else stepBy(down ? 1 : -1);
  });
  if (mouse && !still)
    on(window, "pointermove", (e) => {
      if (covered || e.pointerType === "touch") return;
      const x = e.clientX / S.W, y = e.clientY / S.H;
      hand.toX = x * 2 - 1;
      hand.toY = y * 2 - 1;
      lightTo = [x, y];
      kick();
    });
  on(stage, "pointerdown", (e) => {
    if (cur > -0.5 || (e.target as Element).closest("button, a")) return;
    ground.waveAt(e.clientX / S.W, e.clientY / S.H, 0.22);
    kick();
  });
  on(document, "visibilitychange" as never, () => { playing = ""; kick(); });

  // ---- start ----

  const again = () => { measure(); kick(); };
  const resized = new ResizeObserver(() => { if (stage.clientWidth !== S.W || stage.clientHeight !== S.H) again(); });
  resized.observe(stage);
  measure();
  if (!still && front.scrollTop < 1) dealt = performance.now() + 200;
  frame(performance.now());
  kick();
  stage.classList.add("go");
  if (document.fonts.status !== "loaded") document.fonts.ready.then(() => { if (!ended.signal.aborted) again(); });

  return {
    goTo: (i, jump) => (jump ? jumpTo(topOf(i)) : goTo(i)),
    toTop: (jump) => (jump ? jumpTo(0) : glideTo(0)),
    toContact: (jump) => (jump ? jumpTo(closing.offsetTop) : toContact()),
    screen(i) {
      const r = sheets[i].shot.getBoundingClientRect();
      return { x: r.left, y: r.top, scale: r.width / S.W };
    },
    cover(yes) {
      covered = yes;
      playing = "";
      at = undefined;
      if (yes) { tourStop(); clearInterval(timer); sheets.forEach((s) => s.video?.pause()); }
      else if (mouse) settle(); // a page opened before the last scroll came to rest
      kick();
    },
    focus: (i) => one(".open-btn", scenes[i].el).focus({ preventScroll: true }),
    destroy() {
      ended.abort();
      tourStop();
      board?.stop();
      [raf, bg].forEach(cancelAnimationFrame);
      [idle, letGo, wheel.idle].forEach(clearTimeout);
      clearInterval(timer);
      resized.disconnect();
      stage.classList.remove("go", "named", "phone", "short");
    },
  };
}
