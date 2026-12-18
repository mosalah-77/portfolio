export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** How far `v` is from `a` to `b`, as 0 to 1. */
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The CSS cubic-bezier() curve, as a function. */
export const bezier = (x1: number, y1: number, x2: number, y2: number) => (x: number) => {
  let t = x;
  for (let k = 0; k < 6; k++) {
    const u = 1 - t;
    const off = 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t - x;
    const slope = 3 * u * u * x1 + 6 * u * t * (x2 - x1) + 3 * t * t * (1 - x2);
    if (Math.abs(slope) < 1e-6) break;
    t = clamp(t - off / slope);
  }
  const u = 1 - t;
  return 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t;
};

export type RGB = [number, number, number];
/** "#8fc0e2" as [143, 192, 226]. */
export const rgb = (hex: string) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)) as RGB;

/** Sizes a canvas to its box at up to twice the pixel density, clears it and hands back its context in CSS pixels. */
export function sheet(canvas: HTMLCanvasElement, width: number, height: number) {
  const r = Math.min(2, devicePixelRatio || 1);
  const w = Math.round(width * r);
  const h = Math.round(height * r);
  if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
  const g = canvas.getContext("2d")!;
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, width, height);
  g.lineWidth = 1;
  return g;
}

export const prefersStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const hasMouse = () => matchMedia("(hover: hover) and (pointer: fine)").matches;

type Child = Node | string | null | undefined;
/** Makes an element with a class and children. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string | null, ...kids: Child[]) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  e.append(...kids.filter((k): k is Node | string => k != null));
  return e;
}
