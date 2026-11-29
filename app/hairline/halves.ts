// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "./kernel.js";

/**
 * Halves: one page cut down the middle and drawn apart. The studio's half holds six question bubbles; the
 * client's half holds the answer bubbles, empty until answered. Between them runs the seam, the server, with a
 * pin standing for every saved answer, and over the top of the page hangs the seal. Three parts, one for each
 * step, marked with one, two and three dots.
 * The studio's half: the pointer's place down it sends that many questions across, each as a tab flying over
 * the seam, and the seam pins each answer as it lands. The seam: pointing at it saves the lot, and a dashed
 * twin, the same save sent twice, sets off for it and is turned back. The seal: pointing at it draws the halves
 * together into one page and brings the seal down on them. The slider is the stagger, in ms.
 *
 * The pattern: discrete items. Tweens, a stagger by distance, and hit tests on each part's resting height.
 */
const {
  Cam, clamp, facing, fit, flatDot, lerp, place, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, HW = 42, L = 88, Y0 = 10, PITCH = 12.4, ROW = 8, OPEN = 18, SHUT = 3.2;
const SPINE = 1.3, PIN = 6, SEAL = [-9, -7, 9, 5], UP = 26, SH = 5, TWIN = 900;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;

  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-OPEN / 2 - HW, -8, -2], [OPEN / 2 + HW, -8, -2], [-OPEN / 2 - HW, L, -2], [OPEN / 2 + HW, L, -2], [0, SEAL[1], UP + SH + 4]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the two halves, the bubbles on them, then the seam and its pins, painted back to front
  const halves = [solid(g), solid(g)];
  const ask = [], answer = [], slot = [];
  for (let i = 0; i < N; i++) {
    ask.push({ box: mk("path", { class: "nf" }, g), line: mk("path", { class: "nf lo" }, g) });
    slot.push(mk("path", { class: "nf lo dash" }, g));
    answer.push({ box: mk("path", { class: "nf sil" }, g), line: mk("path", { class: "nf" }, g) });
  }
  const spine = solid(g);
  put(spine, prism(P, front, ...rings(-SPINE, 2, SPINE, L - 2, 1.1, 0.5), 0, 2.5));
  const pins = [];
  for (let i = 0; i < N; i++) pins.push({ el: solid(g), ring: rings(-1.1, Y0 + i * PITCH + 2, 1.1, Y0 + i * PITCH + 6, 0.9, 0.4), h: tween(0) });
  const flying = mk("g", {}, g), tabs = [];
  for (let i = 0; i < N; i++) tabs.push({ el: mk("path", { class: "sil" }, flying), t: tween(0) });
  const twin = mk("path", { class: "nf dash" }, flying);
  const seal = solid(g), sealTop = mk("path", { class: "nf lo" }, g);

  // the marks: one dot on the studio's half, two on the seam, three on the seal
  const dot = (r) => flatDot(g, C, r, "dot m");
  const marks = [[dot(1.3)], [dot(1.1), dot(1.1)], [dot(1.3), dot(1.3), dot(1.3)]];

  const gap = tween(OPEN), drop = tween(UP);
  let sent = -1, sentAt = -1e9;

  /** Bubble i on a half: the studio's sit to the left of their half, the client's to the right of theirs. */
  const bubble = (i, x0, x1, studio, z = 0.3) => {
    const y = Y0 + i * PITCH, w = 24 + ((i * 7) % 3) * 4;
    return studio ? rrect(x0 + 4, y, x0 + 4 + w, y + ROW, 3, 3) : rrect(x1 - 4 - w, y, x1 - 4, y + ROW, 3, 3);
  };
  const at = (ring, z) => poly(ringAt(P, ring, z));

  function draw(now) {
    let moving = false;
    const gp = tval(gap, now), s0 = -gp / 2 - HW, s1 = -gp / 2, c0 = gp / 2, c1 = gp / 2 + HW;
    put(halves[0], prism(P, front, ...rings(s0, 0, s1, L, 4, 1.4), -2, 0));
    put(halves[1], prism(P, front, ...rings(c0, 0, c1, L, 4, 1.4), -2, 0));
    for (let i = 0; i < N; i++) {
      const y = Y0 + i * PITCH, qb = bubble(i, s0, s1, true), ab = bubble(i, c0, c1, false);
      ask[i].box.setAttribute("d", at(qb, 0.3));
      ask[i].line.setAttribute("d", seg(P(s0 + 8, y + ROW / 2, 0.3), P(s0 + 16 + (i % 3) * 3, y + ROW / 2, 0.3)));
      const u = tval(tabs[i].t, now), landed = u > 0.995;
      slot[i].setAttribute("d", landed ? "" : at(ab, 0.3));
      answer[i].box.setAttribute("d", landed ? at(ab, 0.3) : "");
      answer[i].line.setAttribute("d", landed ? seg(P(c1 - 24, y + ROW / 2, 0.3), P(c1 - 8, y + ROW / 2, 0.3)) : "");
      // the tab in flight: from the question bubble, over the seam, to the answer's place
      const e = u * u * (3 - 2 * u), x0 = lerp(s0 + 6, c1 - 22, e), lift = Math.sin(Math.PI * u) * 22;
      tabs[i].el.setAttribute("d", u > 0.01 && !landed ? at(rrect(x0, y + 1, x0 + 16, y + ROW - 1, 2.5, 3), 0.3 + lift) : "");
      const h = tval(pins[i].h, now);
      put(pins[i].el, h > 0.05 ? prism(P, front, ...pins[i].ring, 2.5, 2.5 + h) : { sil: "", crease: "" });
      if (!tdone(tabs[i].t, now) || !tdone(pins[i].h, now)) moving = true;
    }
    // the twin heads for the seam from the last question, gets half way and is turned back
    const k = (now - sentAt) / TWIN, y = Y0 + (N - 1) * PITCH;
    if (sent >= 0 && k > 0 && k < 1) {
      const x = lerp(s0 + 6, -8, Math.sin(Math.PI * k));
      twin.setAttribute("d", at(rrect(x, y + 1, x + 16, y + ROW - 1, 2.5, 3), 0.3 + Math.sin(Math.PI * k) * 12));
      moving = true;
    } else twin.setAttribute("d", "");

    const z = tval(drop, now);
    put(seal, prism(P, front, ...rings(...SEAL, 3, 1.2), z, z + SH));
    sealTop.setAttribute("d", at(rrect(-4.5, -3.5, 4.5, 1.5, 2, 3), z + SH));
    place(marks[0][0], P(s0 + 5, L - 5, 0));
    marks[1].forEach((d, j) => place(d, P(0, L - 8 - j * 5, 2.5)));
    marks[2].forEach((d, j) => place(d, P(-3.6 + j * 3.6, 3.2, z + SH)));
    return moving || !tdone(gap, now) || !tdone(drop, now);
  }
  const B = register(stage, (_dt, now) => draw(now));
  bag.add(B.unregister);

  /** now: the question being asked (0 to N - 1), N the seam, N + 1 the seal, or -1 at rest, two answers in. */
  let now0 = -2;
  function set(next) {
    if (next === now0) return;
    const t = performance.now(), where = next < 0 ? 2 : Math.min(next, N), from = now0 < 0 ? 2 : Math.min(now0, N);
    if (next === N) { sent = N - 1; sentAt = t + 300; }
    now0 = next;
    const part = next < 0 ? -1 : next < N ? 0 : next - N + 1;
    for (let i = 0; i < N; i++) {
      const delay = Math.abs(i - Math.min(where, from)) * stag;
      tset(tabs[i].t, i < where ? 1 : 0, t, delay);
      tset(pins[i].h, i < where ? PIN : 0, t, delay + (i < where ? 450 : 0));
      ask[i].box.classList.toggle("hi", part === 0 && i === where);
      if (part !== 0 && next >= 0) ask[i].box.classList.remove("hi");
    }
    if (next < 0) ask[2].box.classList.add("hi");
    tset(gap, part === 2 ? SHUT : OPEN, t, part === 2 ? 150 : 0);
    tset(drop, part === 2 ? 0.4 : UP, t, part === 2 ? 450 : 0);
    spine.sil.classList.toggle("hi", part === 1);
    seal.sil.classList.toggle("hi", part === 2);
    marks.forEach((m, j) => m.forEach((d) => d.classList.toggle("m", j !== part)));
    read.textContent = next < 0 ? "rest" : next === N + 1 ? "approved" : next === N ? "versions" : "question " + (next + 1);
    B.wake();
  }
  set(-1);

  // Each part is read at its resting height and its resting place, with the halves drawn apart.
  const inside = (q, x0, y0, x1, y1) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1;
  function hit(p) {
    if (inside(unproj(C, p[0], p[1], UP + SH / 2), SEAL[0] - 3, SEAL[1] - 3, SEAL[2] + 3, SEAL[3] + 3)) return N + 1;
    const q = unproj(C, p[0], p[1], 0);
    if (!inside(q, -OPEN / 2 - HW, 0, OPEN / 2 + HW, L)) return -1;
    if (Math.abs(q[0]) < OPEN / 2) return N;
    return q[0] < 0 ? clamp(Math.floor((q[1] - Y0 + 2) / PITCH), 0, N - 1) : -1;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

export default {
  name: "halves",
  means: "A page cut in two: the studio's questions, the client's answers, the server's seam between, and the seal.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[140, 200], [200, 170], [200, 60], null],
  mount,
};
