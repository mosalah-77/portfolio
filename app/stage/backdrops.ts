import type { ProjectId } from "../themes";
import { clamp } from "./math";

// What moves behind each project's scene, drawn faintly in its ink: something from the project itself.
// Nothing is drawn behind the scene's words.

export type Box = [x: number, y: number, width: number, height: number];
export type View = {
  width: number;
  height: number;
  /** Seconds, or 0 for someone who asked for less motion. */
  t: number;
  /** The pointer, as a share of the width and height. */
  hand: [number, number];
  /** The block of words to keep clear of. */
  words: Box;
  ink: string;
  still: boolean;
};

const noise = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const near = (v: View, x: number, y: number) => { const dx = x / v.width - v.hand[0], dy = y / v.height - v.hand[1]; return Math.exp(-(dx * dx + dy * dy) * 24); };
/** 0 over the words and the corners' labels, rising to 1 away from them. */
const clear = (v: View, x: number, y: number, w = 0, h = 0) => {
  const [bx, by, bw, bh] = v.words;
  const dx = Math.max(bx - x - w, x - bx - bw, 0), dy = Math.max(by - y - h, y - by - bh, 0);
  return clamp(Math.hypot(dx, dy) / 44) * clamp((y - 52) / 36) * clamp((v.height - 58 - y - h) / 36);
};

const NI = 57, NJ = 30;
const X = new Float32Array(NJ * (NI + 1)), Y = new Float32Array(X.length), L = new Float32Array(X.length);
const shades: number[][] = Array.from({ length: 64 }, () => []);

/** A sheet of lines seen from above: cloth that dips where it is pressed, or a street grid that rises there. */
function field(g: CanvasRenderingContext2D, v: View, kind: "cloth" | "streets", strength: number, drop = 0) {
  const cloth = kind === "cloth";
  const [amp, fi, fj] = cloth ? [0.22, 0.2, 0.5] : [0.16, 0.4, 0.4];
  const t = v.t * 0.6, a = v.width / 50, ox = v.width * 0.4, oy = v.height * 0.28 + drop;
  const ci = 28 + Math.sin(t * 0.35) * 16, cj = 15 + Math.cos(t * 0.27) * 8;
  for (let j = 0; j < NJ; j++)
    for (let i = 0; i <= NI; i++) {
      const x = ox + (i - j) * a * 0.72, y = oy + (i + j) * a * 0.36, lift = near(v, x, y - drop), n = j * (NI + 1) + i;
      let h = Math.sin(i * fi + t * 0.55) * Math.cos(j * fj - t * 0.4) * a * amp;
      if (cloth) h -= Math.exp(-((i - ci) * (i - ci) + (j - cj) * (j - cj)) / 30) * a * 1.5 + lift * a * 1.6;
      else h += lift * a * 1.4;
      X[n] = x;
      Y[n] = y - h;
      L[n] = lift;
    }
  for (const s of shades) s.length = 0;
  const line = (alpha: number, from: number, via: number, to: number) => {
    const s = Math.min(63, Math.round(alpha * clear(v, X[via], Y[via]) * 100));
    if (s > 0) shades[s].push(from, via, to);
  };
  for (let j = 0; j < NJ; j++) {
    const depth = (0.03 + 0.1 * (j / NJ)) * Math.min(1, (NJ - j) / 5);
    for (let i = 0; i < NI; i += 2) {
      const n = j * (NI + 1) + i;
      line((depth * Math.sin((Math.PI * (i + 1)) / NI) + L[n + 1] * 0.3) * strength, n, n + 1, n + 2);
    }
  }
  for (let j = 0; j < NJ - 1; j++)
    for (let i = cloth ? 1 : 0; i <= NI; i += cloth ? 1 : 3) {
      const n = j * (NI + 1) + i, alpha = L[n] * 0.26 + (cloth ? 0 : 0.04 * Math.sin((Math.PI * i) / NI));
      if (alpha > 0.02) line(alpha * strength, n, n + NI + 1, -1);
    }
  shades.forEach((s, shade) => {
    if (!s.length) return;
    g.strokeStyle = `rgba(${v.ink},${shade / 100})`;
    g.beginPath();
    for (let m = 0; m < s.length; m += 3) {
      g.moveTo(X[s[m]], Y[s[m]]);
      g.lineTo(X[s[m + 1]], Y[s[m + 1]]);
      if (s[m + 2] >= 0) g.lineTo(X[s[m + 2]], Y[s[m + 2]]);
    }
    g.stroke();
  });
  return t;
}

const LOG: [text: string, alarm: boolean][] = [["$ ssh -p 2222 root@127.0.0.1", false], ["login root / nope  refused", true], ["Permission denied, please try again.", false], ["login root / 123456  let in", true], ["root@ubuntu:~# whoami", false], ["command whoami", false], ["command cat /etc/shadow", false]];

export const backdrops: Record<ProjectId, (g: CanvasRenderingContext2D, v: View) => void> = {
  // Two layers of a mattress, dipping where something presses on them.
  fitter(g, v) {
    field(g, v, "cloth", 0.45, v.width * 0.05);
    field(g, v, "cloth", 0.8);
  },
  // Questions rise on one side, answers on the other.
  samepage(g, v) {
    const { width: W, height: H, t } = v;
    for (let n = 0; n < 16; n++) {
      const answer = n % 2 === 1, w = W * (0.09 + noise(n) * 0.1), h = 30 + noise(n + 9) * 22;
      const x = answer ? W * (0.56 + noise(n + 3) * 0.4) - w : W * (0.04 + noise(n + 3) * 0.4);
      const y = H + 60 - ((t * (14 + noise(n + 5) * 16) + noise(n + 7) * (H + 160)) % (H + 160));
      const alpha = (0.08 + near(v, x + w / 2, y) * 0.22) * clear(v, x, y, w, h);
      if (alpha < 0.008) continue;
      g.strokeStyle = `rgba(${v.ink},${alpha})`;
      if (answer) { g.fillStyle = `rgba(37,83,204,${alpha * 0.5})`; g.fillRect(x, y, w, h); }
      g.strokeRect(x + 0.5, Math.round(y) + 0.5, w, h);
      const tail = answer ? x + w - 20 : x + 20, foot = Math.round(y) + 0.5 + h;
      g.beginPath();
      g.moveTo(tail - 6, foot); g.lineTo(tail, foot + 7); g.lineTo(tail + 6, foot);
      g.moveTo(x + 10, y + 12); g.lineTo(x + w - 14, y + 12);
      if (h > 40) { g.moveTo(x + 10, y + 22); g.lineTo(x + w * 0.6, y + 22); }
      g.stroke();
    }
  },
  // Pictures hung from two rails, swaying a little.
  oriel(g, v) {
    const { width: W, height: H, t, words } = v;
    [0.13, 0.52].forEach((at, row) => {
      const rail = Math.round(H * at) + 0.5;
      g.strokeStyle = `rgba(${v.ink},0.16)`;
      g.beginPath();
      g.moveTo(rail > words[1] && rail < words[1] + words[3] ? Math.min(W, words[0] + words[2]) : 0, rail);
      g.lineTo(W, rail);
      g.stroke();
      for (let n = 0; n < 7; n++) {
        const s = row * 20 + n, cx = W * (0.07 + n * 0.145 + noise(s) * 0.03), wire = H * (0.05 + noise(s + 1) * 0.08);
        const w = W * (0.05 + noise(s + 2) * 0.05), h = w * (0.8 + noise(s + 3) * 0.7);
        const alpha = (0.09 + near(v, cx, rail + wire + h / 2) * 0.2) * (cx < W * 0.4 ? 0.6 : 1) * clear(v, cx - w / 2, rail, w, wire + h);
        if (alpha < 0.008) continue;
        g.save();
        g.translate(cx, rail);
        g.rotate(v.still ? 0 : Math.sin(t * 0.5 + s * 1.7) * 0.018 + (v.hand[0] - cx / W) * 0.05);
        g.strokeStyle = `rgba(${v.ink},${alpha})`;
        g.beginPath();
        g.moveTo(0, 0); g.lineTo(-w * 0.3, wire); g.moveTo(0, 0); g.lineTo(w * 0.3, wire);
        g.stroke();
        g.strokeRect(-w / 2, wire, w, h);
        g.strokeRect(-w / 2 + 7, wire + 7, w - 14, h - 14);
        g.restore();
      }
    });
  },
  // A street grid, reports moving along the streets and three pinned problems.
  fixcity(g, v) {
    const t = field(g, v, "streets", 0.8);
    g.fillStyle = "rgba(214,178,94,0.7)";
    for (let n = 0; n < 7; n++) {
      const along = (t * (1.2 + noise(n) * 1.5) + noise(n + 4) * NI) % NI, i = Math.floor(along), u = along - i, a = (3 + n * 4) * (NI + 1) + i;
      const x = X[a] + (X[a + 1] - X[a]) * u, y = Y[a] + (Y[a + 1] - Y[a]) * u;
      g.globalAlpha = clear(v, x, y);
      g.fillRect(x - 2, y - 2, 4, 4);
    }
    [[15, 6], [30, 15], [45, 24]].forEach(([i, j], n) => {
      const a = j * (NI + 1) + i, x = X[a], y = Y[a], p = v.still ? 0.5 : (t * 0.5 + n * 0.33) % 1;
      g.globalAlpha = clear(v, x, y);
      g.strokeStyle = `rgba(214,178,94,${0.6 * (1 - p)})`;
      g.beginPath(); g.ellipse(x, y, p * 26 + 1, p * 13 + 0.5, 0, 0, 7); g.stroke();
      g.strokeStyle = "rgba(214,178,94,0.75)";
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 18); g.stroke();
      g.fillRect(x - 4, y - 26, 8, 8);
    });
    g.globalAlpha = 1;
  },
  // Its own log, scrolling.
  honeypot(g, v) {
    const { width: W, height: H, t } = v;
    g.font = '500 12px "JetBrains Mono", monospace';
    g.textBaseline = "top";
    const cols = Math.max(1, Math.floor(W / 330));
    for (let c = 0; c < cols; c++) {
      const x = W * 0.03 + (c * W * 0.96) / cols, run = t * (9 + c * 4), first = Math.floor(run / 26);
      for (let r = 0; r < H / 26 + 1; r++) {
        const y = r * 26 - (run % 26), [text, alarm] = LOG[(first + r + c * 3) % LOG.length];
        const alpha = (0.06 + near(v, x + 110, y) * 0.3 + 0.05 * (y / H)) * (c ? 1 : 0.5) * clear(v, x, y, 270, 14);
        if (alpha < 0.008) continue;
        g.fillStyle = `rgba(${alarm ? "255,92,147" : v.ink},${alpha})`;
        g.fillText(text, x, y);
      }
    }
  },
};
