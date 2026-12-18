import { DRUM, makeLens, type Kind, type Lens, type Rect, type View } from "./lens";
import type { Project } from "./projects/types";

// The front page without a full-screen shader, for computers that can't keep one up: no graphics chip, or a small one with a large monitor.
// The rooms and the pictures are page elements here, so they are always sharp.
// lens.ts draws three things, each on a canvas of its own: the wall, as flat screens; the drop of glass; and the light on the walls, which is soft enough to be drawn small and shown large.
// Without any WebGL the wall is made of page elements too. The browser needs four times as long for that, which is why it isn't the first choice.

const TURN = 0.06, SPARE = 1.1; // how far the wall turns in a second, and the canvas round the drop, which wobbles
const NONE: Rect = [0, 0, 0, 0];
type Screen = { of: number; name: string };

const make = (name: string, tag = "div") => Object.assign(document.createElement(tag), { className: name });
const mod = (a: number, b: number) => ((a % b) + b) % b;
const px = (v: number) => `${v.toFixed(2)}px`;

/** How a project's picture is turned: a little after the pointer, and swaying by itself. */
export const tilt = ([x, y]: readonly [number, number], time: number, H: number, by = 1) => (by ? `perspective(${px(2.1 * H)}) rotateX(${((-y * 6.9 - Math.cos(time * 0.43) * 0.9) * by).toFixed(3)}deg) rotateY(${((x * 9.2 + Math.sin(time * 0.57) * 1.1) * by).toFixed(3)}deg)` : "none");

/** The drop of glass on a canvas no larger than it has to be. It is drawn at full sharpness at rest; opening, it is shown larger and only its rim is left. Until its shader is ready, and where there is none, it is a plain ring. */
export function makeBead(look: { grounds: string[]; room: string }, kinds: Kind[] = ["NEAR"]) {
  const el = make("bead"), shadow = make("halo"), canvas = make("glint", "canvas") as HTMLCanvasElement;
  el.setAttribute("aria-hidden", "true");
  el.append(shadow, canvas);
  let lens: Lens | null = null, side = 0, rest = 0, W = 0, H = 0, scale = 1;
  const made = makeLens(canvas, look, "drop", kinds).then((l) => { side = 0; return (lens = l); }); // it still has to be told its size
  canvas.addEventListener("webglcontextlost", () => { lens = null; canvas.classList.remove("drawn"); }); // a ring again
  return {
    el, made,
    size(width: number, height: number) { W = width; H = height; scale = Math.min(devicePixelRatio, 2); side = 0; },
    /** `radius` is how large the drop is when it is at rest here. It stays a ring until it may `show`. */
    draw(v: View, radius: number, show = true) {
      const [x, y, r] = v.drop, zoom = Math.max(1, r / radius);
      el.hidden = r < 0.002 || r > 1.25;
      if (el.hidden) return;
      const want = Math.ceil(radius * SPARE * 2 * H);
      if (want !== side || radius !== rest) {
        side = want;
        rest = radius;
        lens?.size(W, H, H, scale, side);
        el.style.width = el.style.height = px(side);
      }
      const half = (side / H / 2) * zoom;
      el.style.transform = `translate(${px((x - half) * H)}, ${px((y - half) * H)}) scale(${zoom.toFixed(4)})`;
      shadow.style.transform = `scale(${((r / radius / zoom) / SPARE).toFixed(4)})`;
      shadow.style.opacity = ((1 - Math.min(1, v.open * 2)) * (v.ghost ?? 1)).toFixed(3);
      if (!lens) return;
      lens.frame(x - half, y - half, zoom, H, scale);
      lens.draw(v);
      if (show && lens.shown()) canvas.classList.add("drawn");
    },
    stop() { made.then((l) => l?.gl.getExtension("WEBGL_lose_context")?.loseContext()); el.remove(); },
  };
}

/** `here` is the place it starts at; what that needs is made ready first. */
export function makeLayers(space: HTMLElement, projects: Project[], room: string, screens: Screen[], slots: number[], here: number) {
  const look = { grounds: projects.map((p) => p.look.ground), room };
  const grounds = [room, ...look.grounds, room], at = space.querySelector(".screen")!;
  const wall = make("wall"), sides = make("sides"), shade = make("shade"), veil = make("veil"), dark = make("dark"), light = make("light", "canvas") as HTMLCanvasElement;
  const among = here > 0 && here <= projects.length, bead = makeBead(look, among ? ["NEXT", "RIM", "HALL", "NEAR"] : ["NEAR", "RIM", "NEXT", "HALL"]);
  const front = make("front", "canvas") as HTMLCanvasElement;
  let soft: Lens | null | undefined, tiles: Lens | null | undefined; // null when there is none to be had
  const made = Promise.all([bead.made, makeLens(light, look, "light", here > projects.length ? ["HALL", "NEXT"] : ["NEXT", "HALL"]).then((l) => { soft = l; fit(); return l; }), makeLens(front, look, "wall").then((l) => { tiles = l; fit(); if (!l && W) hang(built * H); return l; })]);
  let warm = false; // nothing is drawn before all of it is ready, so that nothing has to wait later
  made.then((lenses) => Promise.all(lenses.map((l) => l?.all))).then(() => { warm = true; });
  // The graphics can crash while the page is open. Chrome shows an empty white canvas then, so each goes, and the wall is made of page elements from there on.
  light.addEventListener("webglcontextlost", () => { soft = null; });
  front.addEventListener("webglcontextlost", () => { tiles = null; shown = [-1, -1]; if (W) hang(built * H); });
  bead.el.addEventListener("webglcontextlost", () => space.classList.add("ringed"), true);
  const fit = () => {
    if (!W) return;
    soft?.size(W, H, H, Math.sqrt(90000 / (W * H)));
    tiles?.size(W, deep, H, Math.min(devicePixelRatio, 2));
    front.style.height = px(deep);
    if (letters) tiles?.name(letters, named);
  };
  const places = grounds.map((ground, i) => {
    const el = make(i > projects.length ? "place end" : "place"), p = projects[i - 1];
    el.hidden = true; // draw() says which are there
    el.style.setProperty("--ground", ground);
    if (p) {
      const glass = make("glass"), image = new Image();
      image.srcset = `/img/${p.picture.name}-small.webp ${p.picture.width / 2}w, /img/${p.picture.name}.webp ${p.picture.width}w`;
      image.sizes = "57vw";
      image.alt = "";
      glass.append(image);
      el.append(glass);
    }
    return el;
  });
  const cards = places.map((el) => el.firstElementChild as HTMLElement | null);
  let W = 0, H = 0, deep = 0, rects: Rect[] = [], turns: Animation[] = [], rate = 1, shown = [-1, -1], beat = false, lit_ = 0, depth = 0, began = 0, built = 1, hung = "", spun_ = 0, last = 0, late = 16, skip = false;
  let letters: HTMLCanvasElement | null = null, named: Rect = NONE;

  sides.append(make("side"), make("side")); // the drum turns away into the dark
  shade.append(make("floor")); // solid, so the browser doesn't draw the screens behind it
  const parts = [front, wall, sides, shade, dark, light, ...places, veil];
  for (const el of parts) el.setAttribute("aria-hidden", "true");

  /** The same drum as in lens.ts, out of page elements. It is built at twice the size and shown at half, because the front of it is twice as near. */
  function hang(unit: number) {
    const { radius, eye, around, each, lean, step, gap } = DRUM, u = unit * 2, wide = (2 * Math.PI * radius) / around, high = wide / 1.6;
    const rows = Math.ceil(H / (high * u) / 2 + 0.1);
    const spun = turns[0]?.currentTime ?? began;
    turns.forEach((t) => t.cancel());
    turns = [];
    wall.replaceChildren(...Array.from({ length: rows * 2 + 1 }, (_, i) => {
      const row = i - rows, way = (((row % 2) + 2) % 2) * 2 - 1, tier = make("tier"), el = make("row"), from = (-row * lean * way * 180) / Math.PI;
      el.style.top = px(-row * high * u);
      for (let k = 0; k < around; k++) {
        const { of, name } = screens[slots[mod(k + row * step, each) + each * mod(row, around / each)]], image = new Image();
        image.src = `/img/${name}-small.webp`;
        image.alt = "";
        image.decoding = "sync"; // never an empty screen
        Object.assign(image.style, { width: px((wide - gap * 2) * u), height: px((high - gap * 2) * u), backgroundColor: projects[of].look.ground, transform: `translate(-50%, -50%) rotateY(${((k + 0.5) * 360) / around}deg) translateZ(${px(radius * Math.cos(Math.PI / around) * u)})` });
        el.append(image);
      }
      const turn = el.animate({ transform: [`rotateY(${from}deg)`, `rotateY(${from - 360 * way}deg)`] }, { duration: ((2 * Math.PI) / TURN) * 1000, iterations: Infinity });
      turn.currentTime = spun;
      turn.playbackRate = rate;
      turns.push(turn);
      tier.append(el);
      return tier;
    }));
    depth = eye * u;
  }

  return {
    /** The shaders of the drop and the light, when they are ready. */
    made,
    /** Turns the wall this fast, in radians a second, for this long, and says how far it has come. */
    turn(speed: number, seconds: number) {
      if (tiles !== null) return (spun_ += speed * seconds);
      const next = speed / TURN;
      if (Math.abs(next - rate) > 0.02) { rate = next; turns.forEach((t) => { t.playbackRate = next; }); }
      return (Number(turns[0]?.currentTime ?? 0) / 1000) * TURN;
    },
    /** Puts it on the page, going on from where the shader's wall had got to. */
    begin(spin: number) {
      spun_ = spin;
      began = (spin / TURN) * 1000;
      space.prepend(...parts);
      at.after(bead.el);
      space.classList.add("layers");
      bead.made.then((l) => space.classList.toggle("ringed", !l)); // no glass here, so nothing is said about it
    },
    measure(width: number, height: number, pics: Rect[], orbit: View["orbit"], name: Rect, image: HTMLCanvasElement) {
      W = width; H = height; rects = pics; letters = image; named = name;
      deep = Math.ceil((name[1] - name[3] * 0.1) * H); // under this it is dark
      bead.size(W, H);
      bead.made.then((l) => l?.name(image, name));
      fit();
      const unit = `${orbit[2] * H} ${H}`;
      if (unit !== hung) { hung = unit; built = orbit[2]; if (tiles === null) hang(built * H); }
      cards.forEach((card, i) => {
        if (!card) return;
        const [x, y, w, h] = rects[i - 1], rim = 0.012 * H;
        Object.assign(card.style, { left: px((x - w) * H - rim), top: px((y - h) * H - rim), width: px(w * 2 * H + rim * 2), height: px(h * 2 * H + rim * 2), padding: px(rim) });
      });
      const top = (name[1] - name[3] * 1.5) * H;
      shade.style.top = px(top);
      shade.style.setProperty("--deep", px(deep - top));
      shown = [-1, -1];
    },
    /** `near` is how far it is to the closest stop, and `radius` how large the drop is at rest. */
    draw(v: View, near: number, radius: number) {
      const { from, to, open, fade = 1, orbit, pointer: [mx, my], time, arrive } = v, [x, y, r] = v.drop, fading = fade < 1;
      const base = fading && fade >= 0.5 ? to : from, over = fading || to === base ? -1 : to, now = performance.now();
      late += (Math.min(now - last, 100) - late) * 0.05; // how long a picture takes to get through, lately
      last = now;
      if (base !== shown[0] || over !== shown[1]) {
        shown = [base, over];
        places.forEach((el, i) => {
          el.hidden = i !== base && i !== over;
          el.classList.toggle("through", i === over);
          if (i !== over) el.style.transform = el.style.clipPath = "";
        });
        space.style.backgroundColor = grounds[base];
        dark.hidden = base !== 0 || !!tiles;
      }
      // As the glass fills the window the wall round it goes dark, and then it doesn't have to be drawn. It is most of the work without a graphics chip.
      const dim = over < 0 ? 0 : Math.min(1, Math.max(0, (open - 0.22) / 0.26));
      dark.style.opacity = dim.toFixed(3);
      front.hidden = !tiles || base !== 0 || dim === 1;
      wall.hidden = sides.hidden = shade.hidden = tiles !== null || base !== 0 || dim === 1;
      skip = late > 24 && !skip; // where that is long, the slow wall gives every other one to the glass
      if (warm && !front.hidden && !skip && tiles!.has(projects.length)) { tiles!.draw({ ...v, from: 0, to: 0, time: 0, drop: [0, 0, 0], rects, glass: [NONE] }); if (tiles!.shown()) front.classList.add("drawn"); }
      if (!wall.hidden) {
        wall.style.transform = `translate(${px(orbit[0] * H)}, ${px(orbit[1] * H)}) scale(${(orbit[2] / built / 2).toFixed(4)})`;
        const pitch = `perspective(${px(depth)}) rotateX(${((-(my * 0.12 + arrive * 0.35) * 180) / Math.PI).toFixed(3)}deg)`;
        for (const tier of wall.children) (tier as HTMLElement).style.transform = pitch; // each by itself: sharing one 3D space, Chrome loses pieces of the screens when it has no graphics chip
        shade.style.opacity = (1 - Math.min(1, open / 0.3)).toFixed(3);
      }
      veil.style.opacity = fading ? (1 - Math.abs(fade - 0.5) * 2).toFixed(3) : "0";
      if (fading) veil.style.backgroundColor = grounds[to];

      if (over >= 0) { // the next place, seen through the drop: small at first, and as large as the window once it is open
        const reach = Math.exp(Math.log(0.62) + (Math.log(r) - Math.log(0.62)) * open), s = open * open * (3 - 2 * open), z = r / reach;
        const cx = W / H / 2 + (x - W / H / 2) * s, cy = 0.5 + (y - 0.5) * s, el = places[over];
        el.style.transform = `translate(${px((x - cx * z) * H)}, ${px((y - cy * z) * H)}) scale(${z.toFixed(5)})`;
        el.style.clipPath = `circle(${px(from || open ? reach * H * 0.995 : 1)} at ${px(cx * H)} ${px(cy * H)})`;
      }
      // The picture turns with the pointer once it has arrived. On the way it is flat: a turned one takes twice as long to draw.
      const turn = tilt([mx, my], time, H, Math.max(0, 1 - near / 0.1) ** 2);
      beat = !beat; // at rest the picture and the light move on every other frame, together, so the frames between them cost next to nothing
      if (beat || open) for (const i of [base, over]) if (cards[i]) cards[i]!.style.transform = turn;

      if (soft && !lit_ && soft.shown() && soft.has(base - 1)) lit_ = time; // its first picture is drawn unseen, and then it comes up
      const lit = soft && lit_ && soft.has(base - 1) ? (1 - Math.min(1, Math.max(0, (near - 0.04) / 0.07))) * Math.min(1, (time - lit_) / 0.4 + 0.05) : 0, back = light.hidden && lit > 0;
      light.hidden = !lit;
      light.style.opacity = lit.toFixed(3);
      if (soft && warm && (!soft.shown() || (lit && beat) || back)) soft.draw({ ...v, from: base, to: base, open: 0, fade: 1, drop: [0, 0, 0.0001], rects: rects.map(([a, b, c, d]) => [a, b, -c, d]), glass: [NONE] }, back); // black if it isn't drawn the moment it is shown
      bead.draw({ ...v, glass: [NONE] }, radius, warm && (soft === null || !!soft?.shown())); // not while the light is still being made, or the page would stand still for it
    },
    /** Whether the light has the wall's pictures. */
    hung: () => !!soft?.has(projects.length),
    /** The light alone, drawn this moment. */
    light(v: View) { return soft ? (soft.draw(v, true), light) : null; },
    stop() {
      turns.forEach((t) => t.cancel());
      made.then(([, ...all]) => { for (const l of all) l?.gl.getExtension("WEBGL_lose_context")?.loseContext(); });
      bead.stop();
      for (const el of parts) el.remove();
      space.classList.remove("layers");
      space.style.backgroundColor = "";
    },
  };
}
