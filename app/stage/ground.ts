import { clamp, ease, expoOut, mix, sheet, type RGB } from "./math";

// The front page's ground: a quilted surface seen from above and lit from the upper left, that the stack of project
// sheets stands on and presses into. It is drawn in fine lines. Lines behind a rise are hidden, lines in the stack's
// shadow go dark, and all of it takes the colour of the project being pointed at.

type Point = [x: number, z: number];
export type Footing = {
  width: number;
  height: number;
  phone: boolean;
  still: boolean;
  /** Where the stack stands: its foot on the screen, and how far its sheets step to the side. */
  stack: { x: number; foot: number; step: number };
  /** Where the stack hangs once it has been pulled apart, if it can be. */
  apart?: { x: number };
  /** The list of projects. Its words stay on quiet ground. */
  words: { right: number; top: number; bottom: number };
};
type Wave = { x: number; z: number; strength: number; since: number };
type Mesh = ReturnType<typeof lay>;

const SHADES = 24; // lines are grouped by brightness, so each frame needs only this many strokes

function lay(f: Footing) {
  const { width: W, height: H, phone, stack } = f;
  const cell = phone ? 5 : 8;
  const cols = Math.ceil(W / cell) + 1;
  const horizon = stack.foot - H * (phone ? 0.2 : 0.4);
  const focal = 3 * (stack.foot - horizon);
  const mid = W * 0.5;
  const standsAt = ((stack.x - mid) * 3) / focal;
  const ys: number[] = [];
  const gap = phone ? 8 : 13;
  for (let y = H * 1.24; y > horizon + 9; y -= Math.max(2.6, gap * Math.pow((y - horizon) / (H * 1.24 - horizon), 0.8))) ys.push(y);
  const rows = ys.length;
  const n = rows * cols;
  const field = () => new Float32Array(n);
  const mesh = { quilt: field(), reach: field(), s1: field(), c1: field(), s2: field(), c2: field(), lift: field(), ring: field(), shade: field() };
  const depth = new Float32Array(rows);
  const quiet = new Float32Array(cols).fill(1);
  if (!phone)
    for (let c = 0; c < cols; c++) {
      const t = clamp((c * cell - f.words.right * 1.02) / (f.words.right * 0.3));
      quiet[c] = t * t * (3 - 2 * t);
    }
  const stitch = Math.PI / 0.95;
  for (let r = 0; r < rows; r++) {
    const z = focal / (ys[r] - horizon);
    const far = clamp((15 - z) / 9);
    depth[r] = z;
    for (let c = 0; c < cols; c++) {
      const x = ((c * cell - mid) * z) / focal;
      const m = r * cols + c;
      const puff = Math.abs(Math.sin(stitch * (x + z * 0.8)) * Math.sin(stitch * (x - z * 0.8)));
      mesh.quilt[m] = 0.15 * Math.pow(puff, 0.7) * far;
      const dx = (x - standsAt) / (1.75 + Math.max(0, z - 3.1) * 0.42);
      const dz = (z - 3.1) / (z > 3.1 ? 6.5 : 1.5);
      const d = dx * dx + dz * dz;
      mesh.reach[m] = quiet[c] / (1 + d * d * 0.9 + d * 0.5);
      const p1 = x * 1.5 + z * 0.7;
      const p2 = x * -0.8 + z * 1.35;
      mesh.s1[m] = Math.sin(p1);
      mesh.c1[m] = Math.cos(p1);
      mesh.s2[m] = Math.sin(p2);
      mesh.c2[m] = Math.cos(p2);
    }
  }
  const at = (sx: number, sy: number): Point => {
    const z = focal / (Math.max(sy, horizon + 24) - horizon);
    return [((sx - mid) * z) / focal, z];
  };
  const foot: [Point, Point] = [at(stack.x - 2 * stack.step, stack.foot + (phone ? 4 : H * 0.03)), at(stack.x + 2 * stack.step, stack.foot - (phone ? 40 : H * 0.13))];
  const hung: [Point, Point] = f.apart ? [at(f.apart.x - W * 0.05, H - 96), at(f.apart.x + W * 0.05, H - 120)] : foot;
  return { ...f, ...mesh, cell, cols, rows, horizon, focal, mid, depth, ys: Float32Array.from(ys), foot, hung, skyline: new Float32Array(cols) };
}

export function createGround(canvas: HTMLCanvasElement) {
  let mesh: Mesh | null = null;
  let began = 0;
  const waves: Wave[] = [];
  const shades: number[][] = Array.from({ length: SHADES }, () => []);

  const wave = (x: number, z: number, strength: number) => {
    if (!mesh || mesh.still) return;
    if (waves.length > 5) waves.shift();
    waves.push({ x, z, strength, since: performance.now() });
  };

  return {
    lay(f: Footing) { mesh = lay(f); },
    get busy() { return waves.length > 0; },
    /** A wave from under the stack, `t` of the way along it: a sheet landing, or a project being picked. */
    waveUnder(t: number, strength: number) {
      if (mesh) wave(mix(mesh.foot[0][0], mesh.foot[1][0], t), mix(mesh.foot[0][1], mesh.foot[1][1], t), strength);
    },
    /** A wave from a point on the screen, given as a share of its width and height. */
    waveAt(sx: number, sy: number, strength: number) {
      if (!mesh) return;
      const y = sy * mesh.height;
      if (y < mesh.horizon + 30) return;
      const z = mesh.focal / (y - mesh.horizon);
      wave(((sx * mesh.width - mesh.mid) * z) / mesh.focal, z, strength);
    },
    /** `open` is how far the stack has been pulled apart, `hand` where the pointer is, or null without a mouse. */
    draw(now: number, tint: RGB, open: number, hand: [number, number] | null) {
      if (!mesh) return;
      began ||= now;
      drawMesh(mesh, now, began, open, hand, waves, shades);
      const g = sheet(canvas, mesh.width, mesh.height);
      const colour = tint.map(Math.round).join(",");
      g.lineWidth = mesh.phone ? 1 : 1.25;
      for (let b = 1; b < SHADES; b++) {
        const s = shades[b];
        if (!s.length) continue;
        g.strokeStyle = `rgba(${colour},${b / SHADES})`;
        g.beginPath();
        for (let i = 0; i < s.length; i += 4) {
          if (i < 4 || s[i] !== s[i - 2] || s[i + 1] !== s[i - 1]) g.moveTo(s[i], s[i + 1]);
          g.lineTo(s[i + 2], s[i + 3]);
        }
        g.stroke();
      }
    },
  };
}

/** Works out this frame's heights, light and hidden lines, and sorts the pieces of line into `shades`. */
function drawMesh(m: Mesh, now: number, began: number, open: number, hand: [number, number] | null, waves: Wave[], shades: number[][]) {
  const { cols, rows, cell, horizon, focal, mid, depth, ys, lift, ring, shade, skyline } = m;
  const t = m.still ? 0 : now / 1000;
  const rise = m.still ? 1 : expoOut(clamp((now - began - 150) / 2200));
  const k = ease(open);
  // two slow swells, kept as sums of fixed waves so a frame needs no sines per point
  const a1 = 0.05 * Math.cos(t * 0.5), a2 = 0.05 * Math.sin(t * 0.5), a3 = 0.06 * Math.cos(t * 0.37), a4 = 0.06 * Math.sin(t * 0.37);
  // the stack's foot, as a line on the ground
  const fx = mix(m.foot[0][0], m.hung[0][0], k), fz = mix(m.foot[0][1], m.hung[0][1], k);
  const lx = mix(m.foot[1][0], m.hung[1][0], k) - fx, lz = mix(m.foot[1][1], m.hung[1][1], k) - fz;
  const len2 = lx * lx + lz * lz || 1;
  const handZ = focal / (Math.max((hand?.[1] ?? 0) * m.height, horizon + 42) - horizon);
  const handX = (((hand?.[0] ?? 0) * m.width - mid) * handZ) / focal;
  const press = hand ? 0.1 : 0;
  const rings: [x: number, z: number, radius: number, thick: number, strength: number, near: number, far: number][] = []; // `near` and `far` are squared
  const clock = performance.now();
  for (let i = waves.length - 1; i >= 0; i--) {
    const w = waves[i];
    const age = (clock - w.since) / 1000;
    if (age > 2.4) { waves.splice(i, 1); continue; }
    const radius = 0.15 + age * 3.1, thick = 0.42 + age * 0.2;
    rings.push([w.x, w.z, radius, thick, (w.strength * Math.exp(-age * 1.35)) / (1 + radius * 0.16), Math.max(0, radius - thick) ** 2, (radius + thick) ** 2]);
  }

  for (let r = 0; r < rows; r++) {
    const z = depth[r], row = r * cols, s = z / focal;
    for (let c = 0; c < cols; c++) {
      const i = row + c, x = (c * cell - mid) * s;
      let wave = 0;
      for (const w of rings) {
        const a = x - w[0], b = z - w[1], far = a * a + b * b;
        if (far >= w[6] || far < w[5]) continue; // most points are not on the wave
        const e = (Math.sqrt(far) - w[2]) / w[3], g = Math.max(0, 1 - e * e);
        wave += w[4] * g * g;
      }
      ring[i] = wave;
      const qx = x - fx, qz = z - fz, u = clamp((qx * lx + qz * lz) / len2);
      const dx = qx - u * lx, dz = qz - u * lz, d = dx * dx + dz * dz;
      const ux = dx - 0.26, uz = dz + 0.12, e2 = ux * ux + uz * uz;
      const hx = x - handX, hz = z - handZ, hd = hx * hx + hz * hz;
      lift[i] = rise * (m.quilt[i] + a1 * m.s1[i] + a2 * m.c1[i] + a3 * m.s2[i] - a4 * m.c2[i] - 0.17 / (1 + d * d * 22) - press / (1 + hd * hd * 60)) + wave;
      shade[i] = 1 / (1 + e2 * e2 * 26);
    }
  }

  skyline.fill(m.height + 4);
  for (const b of shades) b.length = 0;
  for (let r = 1; r < rows; r++) {
    const z = depth[r], row = r * cols, ix = focal / z / 2 / cell, iz = 1 / (depth[r] - depth[r - 1]), scale = focal / z;
    let py = 0, pd = 0, pa = 0;
    for (let c = 0; c < cols; c++) {
      const i = row + c, y = ys[r] - lift[i] * scale, clear = skyline[c] - y;
      const hx = (lift[c < cols - 1 ? i + 1 : i] - lift[c ? i - 1 : i]) * ix;
      const hz = (lift[i] - lift[i - cols]) * iz;
      const lit = (0.62 * hx + 0.5 - 0.5 * hz) / Math.sqrt(1 + hx * hx + hz * hz);
      let alpha = (0.08 + (lit > 0 ? lit * lit * 2.7 : 0) + ring[i] * 4.5) * m.reach[i] * (1 - 0.92 * shade[i]) * rise;
      // on a phone the ground lies between the sentence and the list, and fades out before either
      if (m.phone) alpha *= clamp((m.words.top - 6 - y) / 60) * clamp((y - m.words.bottom) / 40);
      if (c && (clear > 0 || pd > 0)) {
        const b = Math.min(SHADES - 1, Math.round((alpha + pa) * 13));
        if (b > 0) {
          const x1 = c * cell, x0 = x1 - cell;
          if (clear <= 0) { const u = pd / (pd - clear); shades[b].push(x0, py, x0 + cell * u, mix(py, y, u)); } // it goes behind a rise here
          else if (pd <= 0) { const u = pd / (pd - clear); shades[b].push(x0 + cell * u, mix(py, y, u), x1, y); }
          else shades[b].push(x0, py, x1, y);
        }
      }
      py = y;
      pd = clear;
      pa = alpha;
    }
    for (let c = 0; c < cols; c++) {
      const y = ys[r] - lift[row + c] * scale;
      if (y < skyline[c]) skyline[c] = y;
    }
  }
}
