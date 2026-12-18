import { clamp, ease, el, prefersStill, span } from "./math";

// The mattress agent's own screens, redrawn: home, the six questions, the wait, the match and the booking.
// On the agent's page a sample fitting plays through them, and anyone can take over by tapping a tile.
// It is plain DOM because the sample redraws it every frame.

const picture = (name: string) => Object.assign(el("img"), { src: `/img/fitter/${name}.webp`, alt: "", decoding: "async", draggable: false });

/** The sample booking's day, so that it is never in the past. */
const nextSaturday = () => {
  const day = new Date();
  day.setDate(day.getDate() + ((6 - day.getDay()) || 7));
  return day.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
};

/** The mattress from the base up, and how far down the picture each layer's label sits once it is open. */
const LAYERS: [file: string, name: string, at: number][] = [
  ["dunlop-layer-cover-base", "Cover base", 84.5],
  ["dunlop-layer-core", "6″ Dunlop core", 66],
  ["dunlop-layer-transition", "2″ Dunlop transition", 50.5],
  ["dunlop-layer-comfort", "2″ Dunlop comfort", 41],
  ["dunlop-layer-cover-top", "Tencel cover", 33.5],
];

/** Fills `host` with the mattress. `set(open, built)` opens it into its layers, or builds it up from the base. */
export function makeMattress(host: HTMLElement) {
  const layers = LAYERS.map(([file, name, at]) => {
    const label = el("div", "lab", name);
    label.style.top = `${at}%`;
    return { image: picture(file), label };
  });
  host.replaceChildren(picture("dunlop-shadow"), ...layers.map((l) => l.image), ...layers.map((l) => l.label));
  return {
    set(open: number, built = 1) {
      layers.forEach(({ image, label }, i) => {
        const there = clamp(built * LAYERS.length - i);
        image.style.transform = `translateY(${-open * i * 5.6 - (1 - there) * 12}%)`;
        image.style.opacity = String(there);
        label.style.setProperty("--o", String(clamp(open * 1.6 - 0.5)));
      });
    },
  };
}

type Option = [picture: string, name: string, detail?: string];
/** `pick` is the sample fitting's answer. */
export const questions: { key: string; ask: string; pick: number; options: Option[] }[] = [
  { key: "Size", ask: "What Size Bed?", pick: 3, options: [["size-twin", "Twin"], ["size-twin-xl", "Twin XL"], ["size-double", "Double"], ["size-queen", "Queen"], ["size-king", "King"]] },
  { key: "Sleeps on", ask: "How Do You Sleep Most Nights?", pick: 0, options: [["position-side", "On my side", "Shoulder and hip press in, so they need cushion"], ["position-back", "On my back", "The lower back needs holding level"], ["position-stomach", "On my stomach", "Hips must not sink, so firmer and flatter"], ["position-mix", "I move around", "We prioritise the position with the biggest need"], ["share-two", "Two of Us, Different Positions", "We ask about both and tell you whose need wins"]] },
  { key: "Feel", ask: "How Should It Feel?", pick: 1, options: [["feel-soft", "Soft", "Sinks in around you"], ["feel-medium", "Medium", "Gives a little, then holds"], ["feel-firm", "Firm", "Holds you up on top"]] },
  { key: "Sleeps hot", ask: "Do You Sleep Hot?", pick: 0, options: [["hot-yes", "Yes, I wake up warm", "We lean to latex that moves more air"], ["hot-no", "No", "Any latex works"]] },
  { key: "Budget", ask: "What Is Your Budget for the Mattress?", pick: 2, options: [["budget-1000", "Up to $1,000"], ["budget-1500", "Up to $1,500"], ["budget-2000", "Up to $2,000"], ["budget-no-limit", "No limit"]] },
  { key: "Sits on", ask: "What Will It Sit On?", pick: 0, options: [["base-slatted", "Slatted frame", "We check the gap between slats"], ["base-boxspring", "Box spring", "Some builds need a board on top"], ["base-platform", "Solid platform", "Allowed, with a note on airflow"], ["base-floor", "The floor", "Allowed, with a note on airflow"], ["base-adjustable", "Adjustable base", "Latex bends with it"]] },
];
const SAMPLE = questions.map((q) => q.pick);
const MATTRESS = "10″ Organic Dunlop Latex Mattress";
const REASONS = ["A soft comfort layer cushions shoulders and hips", "Holds the lower back level", "Firm enough that the hips don't sink", "Built for the position with the biggest need", "Built for the sleeper with the bigger need"];

export type Scene = "home" | "question" | "wait" | "match" | "done";
type State = { scene: Scene; at?: number; picks?: (number | null)[]; open?: number; built?: number; press?: boolean };
export type Board = { layout(): void; play(p: number): void; readonly playing: boolean; restart(): void; stop(): void };

/** Where the first question is. */
export const FIRST = 0.07;
/** The sample fitting at `p`, from 0 at the top of the page's first stretch to 1 at its end. */
function sample(p: number): State {
  if (p < FIRST) return { scene: "home", press: p > 0.045 };
  if (p < 0.67) {
    const t = (p - FIRST) / 0.1, at = Math.min(5, Math.floor(t));
    return { scene: "question", at, picks: SAMPLE.map((pick, i) => (i < at || (i === at && t - at > 0.45) ? pick : null)) };
  }
  if (p < 0.74) return { scene: "wait", at: 5, picks: SAMPLE };
  if (p < 0.92) return { scene: "match", at: 5, picks: SAMPLE, built: ease(span(p, 0.74, 0.8)), open: ease(span(p, 0.79, 0.9)) };
  return { scene: "done", at: 5, picks: SAMPLE, open: 1 };
}

/** Builds the board inside `fit`, which it is scaled to fill. Only a live board has real buttons. `told` hears which screen is up. */
export function makeBoard(fit: HTMLElement, live: boolean, told?: (scene: Scene) => void): Board {
  const still = prefersStill();
  const button = (cls: string, ...kids: (Node | string | null)[]) => {
    if (!live) return el("div", cls, ...kids);
    const b = el("button", cls, ...kids);
    b.type = "button";
    return b;
  };
  const action = (text: string, quiet = false, arrow = "→") => button(quiet ? "a-btn sec" : "a-btn zz", text, el("span", null, arrow));

  // home
  const help = action("Help Me Choose a Mattress");
  const homeBuild = el("div", "build");
  makeMattress(homeBuild).set(1);
  const home = el("div", "scr scr-home",
    el("div", "top",
      el("div", null, el("div", "eyebrow", "A fitting desk for a latex mattress store"), el("p", "h-1", "A Latex Mattress Tailored to How You Sleep"), el("p", "a-lead", "Six questions, like a showroom fitting. Then your build, layer by layer."), help, action("Book a Showroom Fitting", true)),
      homeBuild),
    el("div", "desk-facts", el("div", null, el("b", null, "Showroom by appointment"), "Booked from the store's open times"), el("div", null, el("b", null, "Returns and shipping"), "Answered from the store's policy pages"), el("div", null, el("b", null, "Layer exchange"), "Shown on the drawing, layer by layer")));

  // the six questions
  const step = el("div", "step"), ask = el("p", "h-2"), stack = el("div", "pstack"), grids = el("div", "qs"), notes = el("dl"), count = el("small"), bar = el("div", "pbar");
  const hint = el("span"), restartBtn = button("lnk", "Start over");
  const asked = questions.map((q, i) => {
    const tiles = q.options.map(([file, name, detail], k) => {
      const t = button("tile", picture(file), el("span", null, name), detail ? el("small", null, detail) : null, el("em", null, "Selected"));
      if (live) t.addEventListener("click", () => answer(i, k));
      return t;
    });
    const grid = el("div", "tiles", ...tiles), box = el("div", "q next", grid), note = el("dd", null, "Not answered yet"), row = el("div", null, el("dt", null, q.key), note), block = el("b");
    grid.style.setProperty("--n", String(q.options.length));
    if (q.options.length < 3) grid.style.maxWidth = "520px";
    grids.append(box);
    notes.append(row);
    stack.append(block);
    return { box, tiles, note, row, block };
  });
  const question = el("div", "scr band finder",
    el("div", null, el("div", "qrow", el("div", null, step, ask), el("div", null, stack, el("div", "pcap", "Your build"))), grids, el("div", "foot", hint, restartBtn)),
    el("aside", "notes", el("header", null, el("b", null, "Your fitting notes"), count), bar, notes));

  // the wait
  const line = (w: string, h: string) => { const l = el("div", "ln"); l.style.width = w; l.style.height = h; return l; };
  const block = (colour: string, delay: number, tall = false) => { const b = el("div", "bar-l"); b.style.background = colour; b.style.animationDelay = `${delay}s`; if (tall) b.style.height = "40px"; return b; };
  const wait = el("div", "scr band", el("div", "wait",
    el("div", "work", el("span", "zs", el("i", null, "z"), el("i", null, "z"), el("i", null, "z")), el("span", null, el("b", null, "Measuring twice"), el("small", null, "Matching your answers to the catalogue"))),
    el("div", "sk", el("div", "photo"), el("div", "bd", line("40%", "12px"), line("80%", "20px"), line("30%", "28px"), block("#efe6d3", 0.4), block("#efe6d3", 0.2), block("#e2d5ba", 0, true)))));

  // the match
  const soFar = el("div", "sofar"), made = el("div", "sub"), why = el("ul", "why"), book = action("Book a Fitting to Try It"), again = action("Start Over", true, "↺"), anew = action("Start Over", true, "↺");
  const shut = el("div", "build nolab"), opening = el("div", "build nolab");
  makeMattress(shut).set(0);
  const opened = makeMattress(opening);
  const match = el("div", "scr match", el("div", "step", "Your match, from your six answers"), soFar,
    el("div", "two",
      el("div", "pick", el("div", "photo", shut), el("div", "pin2", el("div", "eyebrow", "Best match for your answers"), el("p", "h-2", MATTRESS), made, why, book, again)),
      el("div", "side", el("div", "eyebrow", "Inside this build"), opening, el("p", "says", el("b", null, "Comfort layer: "), "the one you choose soft, medium or firm."))));

  // the booking
  const done = el("div", "scr done",
    el("div", null, el("div", "ok", el("i"), "Booked on the demo calendar"), el("p", "h-2", "You're Booked. See You Saturday"), el("p", "a-lead", "A calendar invite is on its way. Keep the reference to check or change the booking."), anew),
    el("div", "ticket", el("div", "tb", "Demo booking, nothing was booked with the store"), el("div", "tin", el("div", "eyebrow", "Showroom fitting"), el("div", "when", nextSaturday(), el("br"), "10:45 am"), el("div", "step", "45 minutes"), el("div", "tear"),
      el("dl", "kv", el("dt", null, "Reference"), el("dd", "ref", "DEMO-73EFA783"), el("dt", null, "Where"), el("dd", null, "The store's showroom"), el("dt", null, "To try"), el("dd", null, MATTRESS)))));

  const scenes: Record<Scene, HTMLElement> = { home, question, wait, match, done };
  const board = el("div", "board",
    el("div", "hd", el("b", null, "Mattress Fitting"), el("span", null, "Concept agent, not affiliated with the store", el("i", null, "Built for Agent Games"))),
    el("div", "view", home, question, wait, match, done));
  fit.replaceChildren(board);

  let playing = true; // the sample fitting is in charge until someone taps
  let shown: State = { scene: "home" };
  let key = "";
  let timers: number[] = [];

  function show(s: State) {
    shown = s;
    const { scene, at = 0, picks = [], open = 0, built = 1, press = false } = s;
    told?.(scene);
    for (const k in scenes) {
      const on = k === scene;
      scenes[k as Scene].classList.toggle("on", on);
      if (live) scenes[k as Scene].inert = !on;
    }
    help.classList.toggle("press", press);
    asked.forEach((q, i) => {
      const pick = picks[i] ?? null;
      q.box.classList.toggle("prev", i < at);
      q.box.classList.toggle("next", i > at);
      if (live) q.box.inert = i !== at;
      q.tiles.forEach((t, k) => {
        t.classList.toggle("on", pick === k);
        if (live) t.setAttribute("aria-pressed", String(pick === k));
      });
      q.row.classList.toggle("set", pick != null);
      q.note.textContent = pick != null ? questions[i].options[pick][1] : "Not answered yet";
    });
    const answered = picks.filter((p) => p != null).length;
    asked.forEach((q, i) => q.block.classList.toggle("d", i < answered));
    count.textContent = `${answered} of 6`;
    bar.style.transform = `scaleX(${Math.max(answered, 0.4) / 6})`;
    step.textContent = `Question ${at + 1} of 6`;
    ask.textContent = questions[at].ask;
    if (scene === "match" || scene === "done") {
      const pick = (i: number) => picks[i] ?? SAMPLE[i], name = (i: number) => questions[i].options[pick(i)][1];
      made.textContent = `${name(0)}, 2″ ${name(2)} over 2″ Medium Organic Dunlop`;
      soFar.replaceChildren(...questions.map((_, i) => el("span", null, name(i))));
      why.replaceChildren(...[REASONS[pick(1)], pick(3) === 0 ? "Latex moves air, which suits a hot sleeper" : `A ${name(2).toLowerCase()} feel, as you asked`, pick(4) === 3 ? "No budget limit set" : "Fits your budget"].map((t) => el("li", null, t)));
    }
    again.hidden = anew.hidden = !live || playing;
    restartBtn.hidden = playing;
    hint.textContent = !playing ? "You're answering." : still ? "Tap a tile to answer." : "A sample fitting is playing. Tap a tile to answer it yourself.";
    opened.set(open, built);
  }

  const stop = () => { timers.forEach(clearTimeout); timers = []; };
  const later = (ms: number, then: () => void) => timers.push(window.setTimeout(then, ms));
  function restart() {
    stop();
    playing = true;
    key = "";
    api.play(FIRST);
  }
  function answer(i: number, option: number) {
    if (playing) { playing = false; shown = { scene: "question", at: i, picks: (shown.picks ?? []).slice(0, i) }; }
    if (i !== shown.at) return;
    stop();
    const picks = (shown.picks ?? []).slice();
    picks[i] = option;
    show({ scene: "question", at: i, picks });
    later(620, () => {
      if (i < 5) return show({ scene: "question", at: i + 1, picks });
      show({ scene: "wait", at: i, picks });
      later(2000, () => {
        show({ scene: "match", at: i, picks, open: still ? 1 : 0 });
        if (still) return;
        const from = performance.now();
        const frame = (now: number) => {
          const t = clamp((now - from) / 1300);
          if (shown.scene !== "match" || playing) return;
          shown.open = ease(t);
          opened.set(shown.open);
          if (t < 1) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    });
  }
  if (live) {
    help.addEventListener("click", () => { playing = false; stop(); later(380, () => show({ scene: "question", at: 0, picks: [] })); });
    book.addEventListener("click", () => { playing = false; later(380, () => show({ ...shown, picks: shown.picks?.length ? shown.picks : SAMPLE, scene: "done" })); });
    restartBtn.addEventListener("click", restart);
    for (const b of [again, anew]) b.addEventListener("click", restart);
  }
  show({ scene: "home" });

  const api: Board = {
    /** Lays the board out at the agent's own desktop, tablet or phone width, whichever suits the room, then scales it. */
    layout() {
      const w = fit.clientWidth, h = fit.clientHeight;
      if (!w) return;
      const size = live ? (w < 560 ? 390 : w < 900 && w / h < 1.45 ? 880 : 1180) : w / h > 1.2 ? 1180 : 390;
      board.className = `board${size === 390 ? " m" : size === 880 ? " t" : ""}`;
      board.style.width = `${size}px`;
      board.style.height = `${(h / w) * size}px`;
      board.style.transform = `scale(${w / size})`;
      grids.style.height = `${Math.max(...asked.map((q) => q.box.offsetHeight))}px`;
    },
    play(p: number) {
      if (!playing) return;
      const s = sample(p);
      if (still && s.scene === "match") s.open = s.built = 1; // with less motion it stands open from the start
      const now = JSON.stringify([s.scene, s.at, s.picks, s.press]);
      if (now !== key) { key = now; show(s); }
      else opened.set(s.open ?? 0, s.built ?? 1);
    },
    get playing() { return playing; },
    /** Back to the sample fitting. */
    restart,
    stop,
  };
  return api;
}
