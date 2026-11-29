// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "./kernel.js";

/**
 * Report: the resident's phone and two trays in a row, for the staff and the district, the trays marked with
 * two and three dots, and behind them a stretch of road with a pothole. The pointer's place along the row says whose
 * tray the report card is in. In the first a pin drops on the pothole; in the second two cones go up beside
 * it; in the third the hole closes, the cones fold and the pin lifts away. The slider is how high the card hops.
 *
 * The pattern: one of many, with the street answering after the card. Tweens, staggered from the card outwards.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj,
  tdone, tset, tval, tween, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PITCH = 50, TW = 42, TY0 = 46, TY1 = 80, HOLE = [40, 17], R = 8, CONES = [22, 58], UP = 21;
const WHO = ["resident", "staff", "district"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let hop = value;

  const C = Cam(45, 0.5, 1.74);
  fit(C, [[-6, -6, -7], [156, 90, -7], [156, -6, -7], [-6, 90, -7], [HOLE[0], HOLE[1], 40], [140, 60, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const round = (cx, cy, r, z, n = 24) => circ(r, n).map((q) => P(cx + q.u, cy + q.v, z));

  // the board everything stands on, then the road with its kerb and its centre line
  put(solid(g), prism(P, front, ...rings(-6, -6, 156, 90, 9, 2), -7, -4));
  put(solid(g), prism(P, front, ...rings(0, 0, 150, 34, 4, 1.6), -4, 0));
  mk("path", { class: "nf dash", d: seg(P(64, 17, 0), P(144, 17, 0)) }, g);
  // the square marked out for the repair, and the hole inside it
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(HOLE[0] - 11, HOLE[1] - 11, HOLE[0] + 11, HOLE[1] + 11, 2.5, 3), 0)) }, g);
  const rim = mk("path", { class: "nf sil" }, g), pit = mk("path", { class: "nf lo" }, g);

  // two folding cones and the pin between them, far to near
  const cone = (cx) => {
    const base = solid(g);
    put(base, prism(P, front, ...rings(cx - 5.5, HOLE[1] - 5.5, cx + 5.5, HOLE[1] + 5.5, 1.6, 0.7), 0, 1.2));
    return { cx, body: mk("path", { class: "sil" }, g), band: mk("path", { class: "nf" }, g) };
  };
  const coneA = cone(CONES[0]);
  const needle = mk("path", { class: "nf sil" }, g), head = mk("ellipse", { rx: 6, ry: 6, class: "sil" }, g);
  const coneB = cone(CONES[1]);

  // the trays: a low block with a rim, and its number in dots
  // the resident's side is a phone lying on the board, with a speaker slot and a bar under the screen
  put(solid(g), prism(P, front, ...rings(8, TY0 - 6, 42, TY1 + 6, 6.5, 2.2), 0, 3.4));
  mk("path", { class: "nf lo", d: seg(P(20, TY0 - 2.6, 3.4), P(30, TY0 - 2.6, 3.4)) + seg(P(19, TY1 + 2.6, 3.4), P(31, TY1 + 2.6, 3.4)) }, g);
  // the marks: one dot on the phone, two and three on the trays; the active part's dots light
  const mark = (q) => { const d = flatDot(g, C, 1.1, "dot m"); place(d, q); return d; };
  const marks = [[mark(P(25, TY1 + 2.6, 3.4))], [], []];
  for (let i = 1; i < 3; i++) {
    const x0 = 4 + i * PITCH;
    put(solid(g), prism(P, front, ...rings(x0, TY0, x0 + TW, TY1, 5, 3.2), 0, 3.4));
    for (let k = 0; k <= i; k++) marks[i].push(mark(P(x0 + TW / 2 + (k - i / 2) * 5, TY1 - 2, 3.4)));
  }
  const card = { face: mk("path", { class: "sil hi" }, g), head: mk("path", { class: "nf hi" }, g), rules: mk("path", { class: "nf" }, g) };

  const at = tween(0), lift = tween(0), pin = tween(10), up = tween(0), hole = tween(R);

  function draw(now) {
    const p = tval(at, now), f = p - Math.floor(p), x0 = 4 + p * PITCH + 6;
    const z = 4 + tval(lift, now) + Math.sin(Math.PI * f) * hop, w = (u, v) => P(x0 + u, TY0 + 5 + v, z);
    card.face.setAttribute("d", poly(ringAt(P, rrect(x0, TY0 + 5, x0 + TW - 12, TY1 - 5, 2.4, 3), z)));
    card.head.setAttribute("d", seg(w(5, 6), w(18, 6)));
    card.rules.setAttribute("d", [11, 15, 19].map((v) => seg(w(5, v), w(25, v))).join(""));

    const r = tval(hole, now);
    rim.setAttribute("d", r > 0.3 ? poly(round(HOLE[0], HOLE[1], r, 0)) : "");
    pit.setAttribute("d", r > 2.6 ? open(round(HOLE[0] + 0.8, HOLE[1] + 0.8, r - 2.4, -1.5).slice(2, 15)) : "");

    const h = tval(pin, now), tip = P(HOLE[0], HOLE[1], h), top = P(HOLE[0], HOLE[1], h + 15);
    needle.setAttribute("d", seg(tip, top));
    head.setAttribute("cx", String(top[0])); head.setAttribute("cy", String(top[1] - 5));

    const u = tval(up, now), H = lerp(1.6, UP, u);
    for (const c of [coneA, coneB]) {
      c.body.setAttribute("d", poly(hull(round(c.cx, HOLE[1], 3.8, 1.2, 16).concat(round(c.cx, HOLE[1], 1.1, 1.2 + H, 12)))));
      const mid = circ(lerp(3.8, 1.1, 0.5), 16).map((q) => ({ ...q, u: q.u + c.cx, v: q.v + HOLE[1] }));
      c.band.setAttribute("d", u > 0.15 ? open(ringAt(P, run(mid, front), 1.2 + H * 0.5)) : "");
    }
    return ![at, lift, pin, up, hole].every((t) => tdone(t, now));
  }
  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  let who = -2;
  function set(next) {
    if (next === who) return;
    who = next;
    const now = performance.now(), s = Math.max(next, 0);
    tset(at, s, now, 0);
    tset(lift, next < 0 ? 0 : 5, now, 0);
    tset(pin, next < 0 ? 10 : s === 2 ? 16 : 0, now, 160);
    tset(up, s === 1 ? 1 : 0, now, 320);
    tset(hole, s === 2 ? 0 : R, now, 320);
    marks.forEach((m, k) => m.forEach((d) => d.classList.toggle("m", k !== next)));
    read.textContent = next < 0 ? "rest" : WHO[next];
    B.wake();
  }
  set(-1);

  // read on the board's plane, which never moves: only the pointer's place along the row of trays counts
  bag.add(pointer(stage, {
    move: (p) => set(clamp(Math.floor((unproj(C, p[0], p[1], 0)[0] - 0) / PITCH), 0, 2)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { hop = v; }, destroy: bag.dispose };
}

export default {
  name: "report",
  means: "A report leaves the phone for the staff tray and the district tray, and the pothole is pinned, coned off and patched.",
  rules: [1, 2, 5, 8],
  range: [6, 12, 20],
  tour: [[113, 152], [174, 183], [236, 213], null],
  mount,
};
