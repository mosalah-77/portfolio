// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "./kernel.js";

/**
 * Fitter: a mattress fitting, read left to right. Six answer cards float in a stack, one for each question the
 * shopper answers; in the middle stands the mattress the agent picked; on the right lies a calendar page with a
 * confirmation envelope tucked under it. Three parts, one for each step, marked with one, two and three dots.
 * The cards: the pointer's height on the stack picks the question; that card slides out towards the mattress,
 * the ones above it, answered, sit half out, and the move spreads out from it. The mattress: pointing at it
 * pulls it apart into its five layers, cover first, showing the springs in the core. The calendar: pointing at
 * it books one slot, which rises as a block, and the envelope slides out from under the page.
 * The slider is the stagger, in ms.
 *
 * The pattern: discrete items. Tweens, a stagger by distance, and hit tests on each part's rest or target pose.
 */
const {
  Cam, circ, facing, fit, flatDot, place, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const R = Math.SQRT1_2, N = 6, DX = 36;
const CW = 12, CH = 9, CZ = 3, CG = 7, CT = 0.8, SLIDE = 10, DONE = 4, REST = [1.5, 3, 0, 2.2, 0.6, 1.8], LEN = [14, 9, 16, 11, 7, 13];
const MW = 14, ML = 20, LAYERS = [3, 8, 3, 4, 2], GAP = 7, CORE = 1, H = 20, OPEN = H + 4 * GAP;
const KW = 14, KL = 16, PZ = 0.8, PT = 1.2, ENV = 24 * R, LIFT = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const cx = -DX, cy = DX, kx = DX, ky = -DX, top = PZ + PT;

  const C = Cam(45, 0.5, 2.65);
  fit(C, [
    [cx - CW, cy - CH, 0], [cx - CW, cy + CH, 0], [cx + CW + SLIDE * R, cy - CH - SLIDE * R, CZ + (N - 1) * CG + CT],
    [-MW, -ML, OPEN], [MW, ML, 0], [kx + 7 + ENV, ky + 10 + ENV, 0], [kx + KW, ky - KL, 0], [kx - KW, ky + KL, 0],
  ], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (ring, z) => poly(ringAt(P, ring, z));
  const shift = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

  // the cards, the bottom one first, each with its question drawn as one line
  const cards = [];
  for (let i = N - 1; i >= 0; i--) cards[i] = { el: solid(g), line: mk("path", { class: "nf lo" }, g), o: tween(REST[i]), z: CZ + (N - 1 - i) * CG };
  // the mattress, base first; the springs sit on the core's top, under the layers above it
  let z0 = 0, springs, quilt;
  const layers = LAYERS.map((h, j) => {
    const l = { el: solid(g), z0, h, lift: tween(0) };
    z0 += h;
    if (j === CORE) springs = mk("path", { class: "nf lo" }, g);
    return l;
  });
  quilt = mk("path", { class: "nf lo" }, g);
  // the calendar: the envelope under the page, the page, its header and slots, then the booked slot's block
  const env = solid(g), flap = mk("path", { class: "nf lo" }, g), page = solid(g);
  const grid = mk("path", { class: "nf lo" }, g), booked = solid(g);
  put(page, prism(P, front, ...rings(kx - KW, ky - KL, kx + KW, ky + KL, 2.5, 1.2), PZ, top));
  const slot = (r, c) => { const x = kx - KW + 7.5 + r * 6.6, y = ky - KL + 2.5 + c * 7.2; return [x, y, x + 5.4, y + 6]; };
  let d = seg(P(kx - KW + 5.5, ky - KL + 2, top), P(kx - KW + 5.5, ky + KL - 2, top));
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) d += at(rrect(...slot(r, c), 1.2, 3), top);
  grid.setAttribute("d", d);
  // the booking: one block across two slots of the same row
  const bk = rings(...slot(1, 1).slice(0, 2), ...slot(1, 2).slice(2), 1.4, 0.7);

  // the marks: one dot under the cards, two on the mattress's cover, three on the calendar's header
  const dot = (r) => flatDot(g, C, r, "dot m");
  const marks = [[dot(1.3)], [dot(1.2), dot(1.2)], [dot(1.2), dot(1.2), dot(1.2)]];
  const slotT = tween(0), envT = tween(0);

  function draw(now) {
    let moving = false;
    for (const c of cards) {
      const o = tval(c.o, now), x = cx + o * R, y = cy - o * R, i = cards.indexOf(c);
      put(c.el, prism(P, front, ...rings(x - CW, y - CH, x + CW, y + CH, 2.5, 1), c.z, c.z + CT));
      c.line.setAttribute("d", seg(P(x - CW + 4, y - 3, c.z + CT), P(x - CW + 4 + LEN[i], y - 3, c.z + CT)) + seg(P(x - CW + 4, y + 2, c.z + CT), P(x - CW + 10, y + 2, c.z + CT)));
      if (!tdone(c.o, now)) moving = true;
    }
    let cover = 0;
    layers.forEach((l, j) => {
      const z = l.z0 + tval(l.lift, now);
      put(l.el, prism(P, front, ...rings(-MW, -ML, MW, ML, 3, 1.2), z, z + l.h));
      if (j === CORE) {
        let s = "";
        for (let a = -1; a <= 1; a++) for (let b = -1.5; b <= 1.5; b++) s += at(shift(circ(2.6, 12), a * 9, b * 10), z + l.h);
        springs.setAttribute("d", s);
      }
      cover = z + l.h;
      if (!tdone(l.lift, now)) moving = true;
    });
    quilt.setAttribute("d", [-5, 5].map((x) => seg(P(x, -ML + 3, cover), P(x, ML - 3, cover))).join("") + [-7, 7].map((y) => seg(P(-MW + 3, y, cover), P(MW - 3, y, cover))).join(""));

    const s = tval(envT, now), h = tval(slotT, now);
    // the envelope slides out from under the page towards the viewer, its flap on the side that comes out first
    put(env, prism(P, front, ...rings(kx - 9 + s, ky - 10 + s, kx + 7 + s, ky + 10 + s, 1.5, 0.7), 0, PZ));
    flap.setAttribute("d", seg(P(kx + 7 + s, ky - 9 + s, PZ), P(kx + s - 1, ky + s, PZ)) + seg(P(kx + s - 1, ky + s, PZ), P(kx + 7 + s, ky + 9 + s, PZ)));
    put(booked, h > 0.05 ? prism(P, front, ...bk, top, top + h) : { sil: "", crease: "" });

    place(marks[0][0], P(cx + 6, cy + CH + 4, 0));
    marks[1].forEach((m, j) => place(m, P(MW - 4, ML - 4 - j * 4.5, cover)));
    marks[2].forEach((m, j) => place(m, P(kx - KW + 3, ky - 4 + j * 4, top)));
    return moving || !tdone(slotT, now) || !tdone(envT, now);
  }
  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  /** now: the question being answered (0 to N - 1), N the mattress, N + 1 the calendar, or -1 at rest. */
  let cur = -2;
  function set(next) {
    if (next === cur) return;
    const t = performance.now(), part = next < 0 ? -1 : next < N ? 0 : next - N + 1, from = part === 0 ? next : 0;
    cur = next;
    cards.forEach((c, i) => {
      tset(c.o, part !== 0 ? REST[i] : i === next ? SLIDE : i < next ? DONE : 0, t, Math.abs(i - from) * stag);
      c.el.sil.classList.toggle("hi", part === 0 ? i === next : part < 0 && i === 0);
    });
    // the cover lifts first when it opens and lands last when it shuts
    const last = layers.length - 1;
    layers.forEach((l, j) => tset(l.lift, part === 1 ? j * GAP : 0, t, (part === 1 ? last - j : j) * stag));
    layers[CORE].el.sil.classList.toggle("hi", part === 1);
    tset(slotT, part === 2 ? LIFT : 0, t, 0);
    tset(envT, part === 2 ? ENV : 0, t, part === 2 ? 300 : 0);
    booked.sil.classList.toggle("hi", part === 2);
    marks.forEach((m, j) => m.forEach((el) => el.classList.toggle("m", j !== part)));
    read.textContent = next < 0 ? "rest" : next === N + 1 ? "booked" : next === N ? "layers" : "question " + (next + 1);
    B.wake();
  }
  set(-1);

  // The calendar and the mattress are read on their target pose, the cards on the band each one slides along.
  const inside = (q, x0, y0, x1, y1) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1;
  function hit(p) {
    if (inside(unproj(C, p[0], p[1], top), kx - KW - 2, ky - KL - 2, kx + KW + 2, ky + KL + 2)) return N + 1;
    if (cur === N + 1 && inside(unproj(C, p[0], p[1], PZ), kx - 9 + ENV, ky - 10 + ENV, kx + 7 + ENV, ky + 10 + ENV)) return N + 1;
    for (let z = 0, zt = cur === N ? OPEN : H; z <= zt; z += 2) if (inside(unproj(C, p[0], p[1], z), -MW, -ML, MW, ML)) return N;
    let best = -1, by = Infinity;
    cards.forEach((c, i) => {
      const q = unproj(C, p[0], p[1], c.z + CT), hits = [0, SLIDE / 2, SLIDE].some((o) => inside(q, cx + o * R - CW - 1, cy - o * R - CH - 1, cx + o * R + CW + 1, cy - o * R + CH + 1));
      const dy = Math.abs(p[1] - P(cx, cy, c.z + CT)[1]);
      if (hits && dy < by) { best = i; by = dy; }
    });
    return best;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

export default {
  name: "fitter",
  means: "Six answer cards, a mattress pulled apart into its layers, and a calendar slot booked as the envelope slides out.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[57, 158], [192, 169], [326, 209], null],
  mount,
};
