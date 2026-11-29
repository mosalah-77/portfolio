// @ts-nocheck: drawn in the Hairline figure format, which is plain JavaScript.
import { HL } from "./kernel.js";

/**
 * Gallery: three parts, one for each step, marked with one, two and three dots. The floor in front of the
 * wall is the whole gallery: pointing at it brings every picture forward a little. Along the top of the wall
 * run three rails, one for each room, with every picture hung from its room's rail by a wire: pointing at a
 * rail slides it out, its room's pictures come with it and the rest sink flat. The pictures, in three shapes
 * (wide for the sitting room, square for the kitchen, tall for the bedroom): pointing at one brings its room
 * forward and that picture furthest, as if opened. The slider is how far an opened picture comes off the wall.
 *
 * The pattern: one of many. Tweens, a stagger by distance, and a hit test on the wall's own plane.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, seg, place, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 116, WZ = 90, TOPZ = 103, CELL = 36, ROW = 27, ROOM = 8, FLAT = 0.5, RAIL0 = 1.4, WALL = 3.4;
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
  const wall = solid(g);
  put(wall, prism(P, front, ...rings(-3, -6, WX + 3, 0, 2, 0.8), 0, TOPZ));

  // the rails along the top, one for each room, and the wires the frames hang from, painted behind the frames
  const wires = mk("path", { class: "nf lo" }, g), rails = {};
  Object.keys(SHAPES).forEach((room, k) => {
    const z = WZ + 1.2 + k * 4, grp = mk("g", {}, g);
    rails[room] = { z, ring: rrect(1, z, WX - 1, z + 3, 1.2, 2), sil: mk("path", { class: "sil" }, grp), face: mk("path", { class: "nf" }, grp), d: tween(RAIL0) };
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
  // the marks, painted last: one dot on the floor, two at the rails' end, three on the middle picture's mount
  const dot = () => mk("circle", { r: 1.5, class: "dot m" }, g);
  const marks = [[dot()], [dot(), dot()], [dot(), dot(), dot()]];
  place(marks[0][0], P(WX / 2, 18, 0));
  marks[1].forEach((d, k) => place(d, P(WX + 1.2, 0, WZ + 3.5 + k * 6)));
  const mh = SHAPES[middle.room][1], mcx = 4 + CELL * 1.5, mcz = WZ - 4.5 - ROW * 1.5;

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
    const md = tval(middle.d, now);
    marks[2].forEach((d, k) => place(d, P(mcx - 3.2 + k * 3.2, md, mcz - mh + 2.2)));
    return moving;
  });
  bag.add(B.unregister);

  /** act: null at rest, or the part under the pointer: the wall (step 1), a rail (step 2) or a picture (step 3). */
  let act = null;
  function retarget() {
    const now = performance.now(), room = act && act.room, f0 = act && act.frame;
    for (const f of frames) {
      const delay = f0 ? (Math.abs(f.r - f0.r) + Math.abs(f.c - f0.c)) * 45 : room ? f.r * 45 : 0;
      tset(f.d, !act ? f.d0 : !room ? WALL : f === f0 ? Math.max(out, ROOM + 2) : f.room === room ? ROOM : FLAT, now, delay);
      f.sil.classList.toggle("hi", act ? f === f0 : f === middle);
    }
    for (const r in rails) {
      tset(rails[r].d, !room ? RAIL0 : r === room ? ROOM : FLAT, now, 0);
      rails[r].sil.classList.toggle("hi", !!act && !f0 && r === room);
    }
    wall.sil.classList.toggle("hi", !!act && !room);
    const part = !act ? -1 : f0 ? 2 : room ? 1 : 0;
    marks.forEach((m, k) => m.forEach((d) => d.classList.toggle("m", k !== part)));
    if (f0) { g.append(f0.grp); marks[2].forEach((d) => g.append(d)); }
    read.textContent = !act ? "rest" : f0 ? `${room} ${f0.n}` : room ? `${room} rail` : "all rooms";
    B.wake();
  }
  retarget();

  // The pointer is read on the wall's plane, which never moves: above the pictures are the rails, a picture
  // answers within its own frame and a small margin, and anywhere else on the wall is the wall.
  const s = Math.sin(C.az), c = Math.cos(C.az), zf = Math.sqrt(1 - C.k * C.k), rooms = Object.keys(SHAPES);
  function hit([sx, sy]) {
    const x = (sx - C.ox) / (C.S * c), z = (x * s * C.k - (sy - C.oy) / C.S) / zf;
    if (z < 0) { const q = unproj(C, sx, sy, 0); return q[0] >= -10 && q[0] <= WX + 10 && q[1] >= -10 && q[1] <= 26 ? {} : null; }
    if (x < -3 || x > WX + 3 || z > TOPZ + 2) return null;
    if (z > WZ) return { room: rooms[clamp(Math.floor((z - WZ - 1.2) / 4), 0, 2)] };
    const f = frames.find((f) => { const [hw, hh] = SHAPES[f.room]; return Math.abs(x - f.hook[0]) <= hw + 2.5 && Math.abs(z - (f.hook[1] - hh)) <= hh + 2.5; });
    return f ? { room: f.room, frame: f } : {};
  }
  const same = (a, b) => (!a && !b) || (!!a && !!b && a.room === b.room && a.frame === b.frame);
  bag.add(pointer(stage, {
    move: (p) => { const h = hit(p); if (!same(h, act)) { act = h; retarget(); } },
    leave: () => { if (act) { act = null; retarget(); } },
  }));
  bag.add(() => svg.replaceChildren());

  return { set: (v) => { out = v; if (act) retarget(); }, destroy: bag.dispose };
}

export default {
  name: "gallery",
  means: "A gallery wall, three rails, one for each room, and the pictures: one dot, two dots and three.",
  rules: [1, 2, 4, 5],
  range: [8, 12, 16],
  tour: [[211, 114], [258, 182], [163, 178], null],
  mount,
};
