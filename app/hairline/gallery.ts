// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "./kernel.js";

/**
 * Gallery: a wall hung with nine framed pictures in three shapes, one shape for each room: wide for the
 * sitting room, square for the kitchen, tall for the bedroom. The frame under the pointer picks its room:
 * that room's frames stand off the wall, the others sink flat against it, and the frame itself comes
 * furthest and takes the bright stroke. What moves them is behind the pictures: three rails along the top of
 * the wall, one for each room, with every frame hung from its room's rail by a wire. Picking a room slides
 * its rail out, and its frames go with it. The slider is how far the chosen frame comes off the wall.
 *
 * The pattern: one of many. Tweens, a stagger by distance, and a hit test on the wall's own plane.
 */
const {
  Cam, facing, fit, hull, poly, prism, proj, rings, rrect, seg,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 116, WZ = 90, TOPZ = 103, CELL = 36, ROW = 27, ROOM = 8, FLAT = 0.5, RAIL0 = 1.4;
const SHAPES = { sitting: [14, 8], kitchen: [9, 9], bedroom: [7, 11] };
const HANG = [["bedroom", "sitting", "kitchen"], ["kitchen", "bedroom", "sitting"], ["sitting", "kitchen", "bedroom"]];

/** A frame standing d off the wall: its body, the edge of its face and the mount inside it. */
function frame(P, f, d) {
  const at = (ring, y) => ring.map((q) => P(q.u, y, q.v));
  return { sil: poly(hull(at(f.ring, 0).concat(at(f.ring, d)))), face: poly(at(f.ring, d)), mount: poly(at(f.inner, d)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value;

  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-10, -10, -3], [WX + 10, 26, -3], [-10, 26, -3], [WX + 10, -10, -3], [0, -5, TOPZ], [WX, 0, TOPZ], [0, 18, 60]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the floor, then the wall standing at its back
  put(solid(g), prism(P, front, ...rings(-10, -10, WX + 10, 26, 6, 1.8), -3, 0));
  put(solid(g), prism(P, front, ...rings(-3, -6, WX + 3, 0, 2, 0.8), 0, TOPZ));

  // the rails along the top, one for each room, and the wires the frames hang from, painted behind the frames
  const wires = mk("path", { class: "nf lo" }, g), rails = {};
  Object.keys(SHAPES).forEach((room, k) => {
    const z = WZ + 1.5 + k * 3.6, grp = mk("g", {}, g);
    rails[room] = { z, ring: rrect(1, z, WX - 1, z + 2.4, 1.1, 2), sil: mk("path", { class: "sil" }, grp), face: mk("path", { class: "nf" }, grp), d: tween(RAIL0) };
  });

  const frames = [];
  HANG.forEach((row, r) => row.forEach((room, c) => {
    const [hw, hh] = SHAPES[room], cx = 4 + CELL * (c + 0.5), cz = WZ - 4.5 - ROW * (r + 0.5);
    const hook = [cx, cz + hh];
    const grp = mk("g", {}, g), d0 = 1.6 + ((r * 2 + c * 3) % 4) * 0.7;
    frames.push({
      room, r, c, d0, grp, hook, n: HANG.slice(0, r + 1).flat().filter((x, k) => x === room && k <= r * 3 + c).length,
      ring: rrect(cx - hw, cz - hh, cx + hw, cz + hh, 1.6, 3), inner: rrect(cx - hw + 2.6, cz - hh + 2.6, cx + hw - 2.6, cz + hh - 2.6, 0.8, 3),
      sil: mk("path", { class: "sil" }, grp), face: mk("path", { class: "nf" }, grp), mount: mk("path", { class: "nf lo" }, grp),
      d: tween(d0),
    });
  }));
  const middle = frames[4];

  const B = register(stage, (_dt, now) => {
    let moving = false, w = "";
    for (const room in rails) {
      const rl = rails[room], d = tval(rl.d, now), at = (y) => rl.ring.map((q) => P(q.u, y, q.v));
      rl.sil.setAttribute("d", poly(hull(at(0).concat(at(d))))); rl.face.setAttribute("d", poly(at(d)));
      if (!tdone(rl.d, now)) moving = true;
    }
    for (const f of frames) {
      const rl = rails[f.room];
      w += seg(P(f.hook[0], tval(rl.d, now), rl.z), P(f.hook[0], tval(f.d, now), f.hook[1]));
      const q = frame(P, f, tval(f.d, now));
      f.sil.setAttribute("d", q.sil); f.face.setAttribute("d", q.face); f.mount.setAttribute("d", q.mount);
      if (!tdone(f.d, now)) moving = true;
    }
    wires.setAttribute("d", w);
    return moving;
  });
  bag.add(B.unregister);

  let act = null;
  function retarget() {
    const now = performance.now();
    for (const f of frames) {
      const delay = act ? (Math.abs(f.r - act.r) + Math.abs(f.c - act.c)) * 45 : 0;
      tset(f.d, !act ? f.d0 : f === act ? Math.max(out, ROOM) : f.room === act.room ? ROOM : FLAT, now, delay);
      f.sil.classList.toggle("hi", act ? f === act && out > ROOM : f === middle);
    }
    for (const room in rails) {
      tset(rails[room].d, !act ? RAIL0 : room === act.room ? ROOM : FLAT, now, 0);
      rails[room].sil.classList.toggle("hi", !!act && room === act.room && out <= ROOM);
    }
    if (act) g.append(act.grp);
    read.textContent = act ? `${act.room} ${act.n}` : "rest";
    B.wake();
  }
  retarget();

  // the pointer is read on the wall's plane, where the frames hang at rest; a whole cell answers, not only its frame
  const s = Math.sin(C.az), c = Math.cos(C.az), zf = Math.sqrt(1 - C.k * C.k);
  function hit([sx, sy]) {
    const x = (sx - C.ox) / (C.S * c), z = (x * s * C.k - (sy - C.oy) / C.S) / zf;
    const col = Math.floor((x - 4) / CELL), row = Math.floor((WZ - 4.5 - z) / ROW);
    return col < 0 || col > 2 || row < 0 || row > 2 ? null : frames[row * 3 + col];
  }
  bag.add(pointer(stage, {
    move: (p) => { const f = hit(p); if (f !== act) { act = f; retarget(); } },
    leave: () => { if (act) { act = null; retarget(); } },
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { out = v; if (act) retarget(); }, destroy: bag.dispose };
}

export default {
  name: "gallery",
  means: "Nine pictures hung from three rails, one rail for each room: point at a picture and its rail slides its room out.",
  rules: [1, 2, 4, 5],
  range: [8, 12, 16],
  tour: [[211, 114], [258, 182], [163, 178], null],
  mount,
};
