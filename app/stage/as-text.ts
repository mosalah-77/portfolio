import { clamp, el, hasMouse } from "./math";

// The honeypot's dashboard redrawn in text characters. It prints in row by row, clears to the picture, and shows
// again in a window under the pointer, or whole on a tap.

const RAMP = " .:-=+*#%@";
const LENS = { w: 250, h: 150 };

export function showAsText(box: HTMLElement) {
  const image = box.querySelector("img")!;
  const canvas = el("canvas"), lens = el("i", "as-text-lens");
  canvas.setAttribute("aria-hidden", "true");
  box.append(canvas, lens);
  let W = 0, H = 0, rows = 30, ready = false, whole = false, size = 0, goal = 0, x = 0, y = 0, frame = 0;
  const timers: number[] = [];

  function paint() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !image.naturalWidth || (w === W && h === H)) return;
    W = w;
    H = h;
    const font = W < 520 ? 8 : 11, cw = font * 0.6, ch = Math.round(font * 1.22), cols = Math.floor(W / cw), d = Math.min(devicePixelRatio || 1, 2);
    rows = Math.floor(H / ch);
    // each character looks at a 3 by 4 patch of the picture and takes its brightest point
    const small = el("canvas"), SX = 3, SY = 4;
    small.width = cols * SX;
    small.height = rows * SY;
    const s = small.getContext("2d", { willReadFrequently: true })!;
    s.drawImage(image, 0, 0, small.width, small.height);
    const px = s.getImageData(0, 0, small.width, small.height).data;
    canvas.width = Math.round(W * d);
    canvas.height = Math.round(H * d);
    const g = canvas.getContext("2d")!;
    g.setTransform(d, 0, 0, d, 0, 0);
    g.fillStyle = "#0b0e17";
    g.fillRect(0, 0, W, H);
    g.font = `500 ${font}px "JetBrains Mono", monospace`;
    g.textBaseline = "top";
    const left = (W - cols * cw) / 2;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        let best = 0, at = 0;
        for (let v = 0; v < SY; v++)
          for (let u = 0; u < SX; u++) {
            const o = ((r * SY + v) * small.width + c * SX + u) * 4, l = Math.max(px[o], px[o + 1], px[o + 2]);
            if (l > best) { best = l; at = o; }
          }
        const l = best / 255;
        if (l < 0.2) continue;
        const full = 255 / best;
        g.fillStyle = `rgba(${Math.round(px[at] * full)},${Math.round(px[at + 1] * full)},${Math.round(px[at + 2] * full)},${Math.min(1, 0.35 + l).toFixed(2)})`;
        g.fillText(RAMP[Math.min(RAMP.length - 1, Math.round(Math.pow((l - 0.2) / 0.8, 0.7) * (RAMP.length - 2)) + 1)], left + c * cw, r * ch);
      }
  }
  const clip = (...sides: (string | number)[]) => { canvas.style.clipPath = `inset(${sides.join(" ")})`; };
  function follow() {
    frame = 0;
    size += (goal - size) * 0.28;
    if (Math.abs(goal - size) < 0.01) size = goal;
    const w = LENS.w * size, h = LENS.h * size, cx = clamp(x, 0, W), cy = clamp(y, 0, H);
    lens.style.opacity = size > 0 ? "1" : "0";
    if (size <= 0) clip("100%", 0, 0, 0);
    else {
      clip(`${Math.max(0, cy - h / 2)}px`, `${Math.max(0, W - cx - w / 2)}px`, `${Math.max(0, H - cy - h / 2)}px`, `${Math.max(0, cx - w / 2)}px`);
      Object.assign(lens.style, { transform: `translate3d(${cx - w / 2}px, ${cy - h / 2}px, 0)`, width: `${w}px`, height: `${h}px` });
    }
    if (size !== goal) frame = requestAnimationFrame(follow);
  }
  const kick = () => { frame ||= requestAnimationFrame(follow); };
  const move = (e: PointerEvent) => {
    if (!ready || e.pointerType === "touch") return;
    const r = box.getBoundingClientRect();
    x = e.clientX - r.left;
    y = e.clientY - r.top;
    goal = 1;
    kick();
  };
  const leave = () => { if (ready) { goal = 0; kick(); } };
  const tap = () => {
    if (!ready || hasMouse()) return;
    whole = !whole;
    canvas.style.transition = "clip-path 0.7s cubic-bezier(0.16, 1, 0.3, 1)";
    clip(whole ? 0 : "100%", 0, 0, 0);
  };
  box.addEventListener("pointermove", move);
  box.addEventListener("pointerleave", leave);
  box.addEventListener("click", tap);
  const resized = new ResizeObserver(() => { if (ready) paint(); });
  resized.observe(box);

  let gone = false;
  Promise.all([document.fonts.load('500 11px "JetBrains Mono"'), image.decode(), new Promise((r) => timers.push(window.setTimeout(r, 650)))]).then(() => {
    if (gone) return;
    paint();
    if (!W) return;
    box.classList.add("go");
    canvas.style.transition = `clip-path 1.1s steps(${rows})`;
    clip(0, 0, "100%", 0);
    canvas.getBoundingClientRect();
    clip(0, 0, 0, 0);
    timers.push(window.setTimeout(() => {
      box.classList.add("lit");
      canvas.style.transition = "clip-path 0.9s cubic-bezier(0.65, 0, 0.35, 1)";
      clip("100%", 0, 0, 0);
      timers.push(window.setTimeout(() => { canvas.style.transition = ""; ready = true; }, 950));
    }, 1500));
  }, () => {}); // no picture, no text: the page still shows the image's alt text

  return () => {
    gone = true;
    timers.forEach(clearTimeout);
    cancelAnimationFrame(frame);
    resized.disconnect();
    box.removeEventListener("pointermove", move);
    box.removeEventListener("pointerleave", leave);
    box.removeEventListener("click", tap);
    canvas.remove();
    lens.remove();
    box.classList.remove("go", "lit");
  };
}
