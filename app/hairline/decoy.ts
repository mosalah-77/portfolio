// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "./kernel.js";

/**
 * Decoy: a server cabinet on a round plinth that is only a painted flat. From the front it shows six blades
 * and their lamps. The pointer's place across the stage turns the plinth: side on, the cabinet is as thin as
 * a board, and behind it are the battens and props that hold it up and a recorder paying out a paper roll.
 * Three marks on the plinth's front rim, fixed on the screen: one dot, two and three. The pointer's third of
 * the stage picks one, and the plinth turns to that view: the front, edge on, or the back.
 * The slider is how far round the back view turns, in degrees.
 *
 * The pattern: push the camera. One spring on the angle; the paint order follows which side faces the eye.
 */
const {
  Cam, circ, clamp, facing, poly, prism, proj, rad, rings, ringAt, rrect, seg,
  spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const A0 = 9, HW = 32, T = 2.5, H = 74, BLADES = 6, LIT = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value;

  const C = Cam(A0, 0.5, 2.5);
  C.ox = 200; C.oy = 236;
  const g = mk("g", {}, svg);
  const plinth = solid(g), rear = mk("g", {}, g), flat = mk("g", {}, g);

  // the flat: a thin slab, the blades and lamps painted on its front, the battens on its back
  const slab = solid(flat), blades = mk("path", { class: "nf lo" }, flat), battens = mk("path", { class: "nf lo" }, flat);
  const lamps = [];
  for (let i = 0; i < BLADES; i++) lamps.push(mk("circle", { r: 1.5, class: "dot off" }, flat));
  // behind it: the paper, the two props, the recorder and its reel
  const paper = mk("path", { class: "sil" }, rear), lines = mk("path", { class: "nf lo" }, rear);
  const props = mk("path", { class: "nf sil" }, rear), box = solid(rear), reel = solid(rear), hub = mk("path", { class: "nf lo" }, rear);

  const pr = circ(47, 96), pi = circ(44.6, 96), [sr, si] = rings(-HW, -T, HW, T, 1.2, 0.7), [br, bi] = rings(-13, -25, 13, -8, 3, 1);
  const shift = (ring, y) => ring.map((q) => ({ ...q, v: q.v + y })), rr = shift(circ(8.5, 40), -16.5), ri = shift(circ(7, 40), -16.5), rh = shift(circ(2.4, 20), -16.5);
  const bladeZ = (i) => 9 + i * 10.2;

  // the marks stay put on the screen while the plinth turns under them; painted last so nothing covers them
  const marks = [110, 200, 290].map((x, n) => Array.from({ length: n + 1 }, (_, k) => {
    const d = flatDot(g, C, 1.3, "dot m"); place(d, [x + (k - n / 2) * 9, 236 + 50 * Math.sqrt(1 - ((x - 200) / 100) ** 2)]); return d;
  }));
  const az = spring(A0);
  let side = 0, order = 0, drawn = NaN;

  function draw() {
    if (az.x === drawn) return;
    drawn = az.x;
    C.az = rad(az.x);
    const P = proj(C), front = facing(C), see = Math.cos(C.az);
    put(plinth, prism(P, front, pr, pi, -4, 0));
    put(slab, prism(P, front, sr, si, 0, H));

    const face = (y) => (ring) => poly(ring.map((q) => P(q.u, y, q.v)));
    blades.setAttribute("d", see > 0.03 ? Array.from({ length: BLADES }, (_, i) => face(T)(rrect(-HW + 5, bladeZ(i), HW - 5, bladeZ(i) + 7.4, 1.6, 3))).join("") : "");
    lamps.forEach((el, i) => { el.setAttribute("r", see > 0.03 ? "1.5" : "0"); place(el, P(-HW + 10, T, bladeZ(i) + 3.7)); });
    battens.setAttribute("d", see < -0.03
      ? face(-T)(rrect(-HW + 5, 5, HW - 5, H - 5, 1.2, 3)) + seg(P(-HW + 5, -T, H / 2), P(HW - 5, -T, H / 2)) + seg(P(-HW + 5, -T, 20), P(-HW + 20, -T, 5)) + seg(P(HW - 5, -T, 20), P(HW - 20, -T, 5))
      : "");

    paper.setAttribute("d", poly([[-6, -24], [6, -24], [6, -43], [-6, -43]].map(([x, y]) => P(x, y, 0.4))));
    lines.setAttribute("d", [-28, -31.5, -35, -38.5].map((y) => seg(P(-3.5, y, 0.4), P(3.5 - (y % 2 ? 2 : 0), y, 0.4))).join(""));
    props.setAttribute("d", [-20, 20].map((x) => seg(P(x, -T, 54), P(x, -30, 0)) + seg(P(x, -T, 0), P(x, -30, 0))).join(""));
    put(box, prism(P, front, br, bi, 0, 9));
    put(reel, prism(P, front, rr, ri, 9, 19));
    hub.setAttribute("d", poly(ringAt(P, rh, 19)));

    // whichever of the flat and what stands behind it is farther from the eye is painted first
    const o = see > 0 ? 1 : 2;
    if (o !== order) {
      order = o;
      if (o === 1) { g.append(rear, flat); rear.append(paper, lines, props, box.g, reel.g, hub); }
      else { g.append(flat, rear); rear.append(box.g, reel.g, hub, props, paper, lines); }
      marks.flat().forEach((d) => g.append(d));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(az, dt); draw(); return m; });
  bag.add(B.unregister);

  /** side: 0 the front, 1 edge on, 2 the back. Read from where the plinth is heading, never from where it is. */
  function aim(t, name) {
    az.t = t;
    side = t < 62 ? 0 : t < 118 ? 1 : 2;
    lamps.forEach((el, i) => { el.classList.toggle("off", i !== LIT || side !== 0); });
    slab.sil.classList.toggle("hi", side === 1);
    reel.sil.classList.toggle("hi", side === 2);
    marks.forEach((m, k) => m.forEach((d) => d.classList.toggle("m", name === "rest" || k !== side)));
    read.textContent = name || ["front", "hollow", "log"][side];
    B.wake();
  }
  aim(A0, "rest");
  draw();

  bag.add(pointer(stage, {
    move: (p) => aim([A0, 90, far][clamp(Math.floor((p[0] - 70) / (260 / 3)), 0, 2)]),
    leave: () => aim(A0, "rest"),
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { far = v; }, destroy: bag.dispose };
}

export default {
  name: "decoy",
  means: "A server cabinet that is only a painted flat, turned to its front, its edge and the recorder behind it.",
  rules: [3, 4, 6, 8],
  range: [140, 156, 170],
  tour: [[80, 150], [200, 150], [320, 150], null],
  mount,
};
