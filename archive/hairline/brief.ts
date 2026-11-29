// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "../../app/hairline/kernel.js";

/**
 * Brief: three parts, one for each step, marked with one, two and three dots. In front, the client's
 * clipboard with six question slips: the pointer's place down it is how far the client has got, and each
 * answer flies to the stack as a sheet. Behind it, the server's stack: pointing at it fills it, and a dashed
 * twin, the same save sent twice, sets off with the last sheet and is turned back. Over the stack, the stamp:
 * pointing at it brings it down on the top sheet, the one version that is approved. The slider is the stagger, in ms.
 *
 * The pattern: discrete items. Tweens, a stagger by distance, and a hit test on the board's own plane.
 */
const {
  Cam, clamp, facing, flatDot, place, fit, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, W = 70, L = 98, Y0 = 14, PITCH = 13, DEEP = 10, LIFT = 7;
const SX = [18, 52], SY = [-56, -26], GAP = 3.4, TOP = 1 + N * GAP, UP = 15, TWIN = 900;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 1.84);
  fit(C, [[-4, -8, -3], [W + 4, L + 4, -3], [W + 4, -8, -3], [-4, L + 4, -3], [SX[0] - 6, SY[0] - 6, -3], [SX[1] + 6, SY[0] - 6, -3], [SX[1], SY[0], TOP + UP + 22]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // behind: the server's plinth, the stack on it and the stamp over it
  put(solid(g), prism(P, front, ...rings(SX[0] - 6, SY[0] - 6, SX[1] + 6, SY[1] + 6, 7, 1.8), -3, 0));
  const stack = mk("g", {}, g);
  const die = solid(g), neck = solid(g), knob = solid(g), drop = tween(UP);
  const mx = (SX[0] + SX[1]) / 2, my = (SY[0] + SY[1]) / 2;
  const dieR = rings(mx - 10, my - 9, mx + 10, my + 9, 2.5, 1), neckR = rings(mx - 4, my - 3.5, mx + 4, my + 3.5, 3, 0.8), knobR = rings(mx - 7, my - 6, mx + 7, my + 6, 6, 1.4);

  // in front: the board, the clip at its far end, and the slips
  put(solid(g), prism(P, front, ...rings(-4, -8, W + 4, L + 4, 7, 1.8), -3, 0));
  put(solid(g), prism(P, front, ...rings(18, -6, W - 18, 7, 3, 1.1), 0, 4));
  put(solid(g), prism(P, front, ...rings(27, -9, W - 27, -2, 2.4, 0.9), 4, 8));
  const slips = [];
  for (let i = 0; i < N; i++) {
    const grp = mk("g", {}, g);
    slips.push({ face: mk("path", { class: "sil" }, grp), ask: mk("path", { class: "nf lo" }, grp), answer: mk("path", { class: "nf sil" }, grp), z: tween(0.5), a: tween(0) });
  }
  // a sheet is drawn in the stack once it has landed, and over the board while it is in the air
  const flying = mk("g", {}, g), sheets = [];
  for (let i = 0; i < N; i++) sheets.push({ on: mk("path", { class: "sil" }, stack), air: mk("path", { class: "sil" }, flying), t: tween(0) });
  const twin = mk("path", { class: "nf dash" }, flying);
  // the marks: one dot on the board, two on the stack's plinth, three on the stamp's knob
  const mark = (n) => Array.from({ length: n }, () => flatDot(g, C, 1.25, "dot m"));
  const marks = [mark(1), mark(2), mark(3)];
  marks[0].forEach((d) => place(d, P(W - 3, L - 1, 0)));
  marks[1].forEach((d, k) => place(d, P(SX[1] + 3, my - 4 + k * 8, 0)));
  let sent = -1, sentAt = -1e9;

  /** Answer i on its way: u 0 is the slip it was written on, u 1 its place in the stack. */
  const flight = (i, u) => {
    const y = Y0 + i * PITCH, e = u * u * (3 - 2 * u);
    return poly(ringAt(P, rrect(lerp(7, SX[0], e), lerp(y, SY[0], e), lerp(W - 7, SX[1], e), lerp(y + DEEP, SY[1], e), 2, 3), lerp(1, 1 + i * GAP, e) + Math.sin(Math.PI * u) * 26));
  };

  function draw(now) {
    let moving = false;
    slips.forEach((s, i) => {
      const y = Y0 + i * PITCH, z = tval(s.z, now), a = tval(s.a, now);
      s.face.setAttribute("d", poly(ringAt(P, rrect(7, y, W - 7, y + DEEP, 2, 3), z)));
      s.ask.setAttribute("d", seg(P(12, y + 3.4, z), P(34 + (i % 3) * 5, y + 3.4, z)));
      s.answer.setAttribute("d", a > 0.02 ? seg(P(12, y + 6.9, z), P(lerp(12, W - 13 - (i % 2) * 9, a), y + 6.9, z)) : "");
      const u = tval(sheets[i].t, now), landed = u > 0.995;
      sheets[i].on.setAttribute("d", landed ? flight(i, 1) : "");
      sheets[i].air.setAttribute("d", !landed && u > 0.01 ? flight(i, u) : "");
      if (!tdone(s.z, now) || !tdone(s.a, now) || !tdone(sheets[i].t, now)) moving = true;
    });
    // the twin sets off with the sheet it copies, gets half way and is turned back
    const k = (now - sentAt) / TWIN;
    twin.setAttribute("d", sent >= 0 && k > 0 && k < 1 ? flight(sent, 0.5 * Math.sin(Math.PI * k)) : "");
    if (sent >= 0 && k < 1) moving = true;

    const h = TOP + tval(drop, now);
    put(die, prism(P, front, ...dieR, h, h + 5));
    put(neck, prism(P, front, ...neckR, h + 5, h + 14));
    put(knob, prism(P, front, ...knobR, h + 14, h + 20));
    marks[2].forEach((d, k) => place(d, P(mx - 4.5 + k * 4.5, my, h + 20)));
    return moving || !tdone(drop, now);
  }
  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  /** at: the slip being answered, N the stack, N + 1 the stamp, or -1 at rest, which is a brief two answers in. */
  let at = -2;
  function set(next) {
    if (next === at) return;
    const now = performance.now(), where = next < 0 ? 2 : Math.min(next, N), from = at < 0 ? 2 : Math.min(at, N);
    if (next === N) { sent = N - 1; sentAt = now + 250; }
    else if (at !== -2 && where > from && next >= 0) { sent = where - 1; sentAt = now + Math.abs(where - 1 - from) * stag; }
    at = next;
    const part = next < 0 ? -1 : next < N ? 0 : next - N + 1;
    marks.forEach((m, k) => m.forEach((d) => d.classList.toggle("m", k !== part)));
    slips.forEach((s, i) => {
      const delay = Math.abs(i - Math.min(where, from)) * stag;
      tset(s.a, i < where ? 1 : 0, now, delay);
      tset(s.z, i === where ? LIFT : 0.5, now, delay);
      tset(sheets[i].t, i < where ? 1 : 0, now, delay);
      s.face.classList.toggle("hi", i === where);
      sheets[i].on.classList.toggle("hi", part === 1 && i === N - 1);
    });
    tset(drop, part === 2 ? 0.6 : UP, now, part === 2 ? 200 : 0);
    die.sil.classList.toggle("hi", part === 2);
    read.textContent = next < 0 ? "rest" : next === N + 1 ? "approved" : next === N ? "versions" : "question " + (next + 1);
    B.wake();
  }
  set(-1);

  // Each part is read at its resting height: the stamp where it hangs, the stack on its plinth, the board on the ground.
  const inside = (q, x0, y0, x1, y1) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1;
  function hit(p) {
    if (inside(unproj(C, p[0], p[1], TOP + UP + 10), mx - 13, my - 12, mx + 13, my + 12)) return N + 1;
    if (inside(unproj(C, p[0], p[1], TOP / 2), SX[0] - 6, SY[0] - 6, SX[1] + 6, SY[1] + 6)) return N;
    const q = unproj(C, p[0], p[1], 0);
    if (inside(q, -4, -8, W + 4, L + 4)) return clamp(Math.floor((q[1] - Y0 + 1.5) / PITCH), 0, N - 1);
    return -1;
  }
  bag.add(pointer(stage, {
    move: (p) => set(hit(p)),
    leave: () => set(-1),
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

export default {
  name: "brief",
  means: "The client's clipboard, the server's version stack and the approval stamp, one dot, two dots and three.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[212, 187], [161, 213], [112, 237], null],
  mount,
};
