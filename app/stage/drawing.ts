import { useCallback, useEffect, useRef, useState } from "react";
import { HL } from "../hairline/kernel.js";
import { clamp, span } from "./math";

/** A drawing in the Hairline figure format: see app/hairline. */
export type Figure = {
  name: string;
  range: number[];
  mount(to: { stage: HTMLElement; svg: SVGElement; read: { textContent: string | null } }, value: number): { destroy(): void };
};

const send = (el: HTMLElement, type: string, x = 0, y = 0) => {
  const r = el.getBoundingClientRect();
  el.dispatchEvent(new PointerEvent(type, { clientX: r.left + (x / 400) * r.width, clientY: r.top + (y / 320) * r.height, pointerType: "mouse" }));
};

/**
 * Draws the figure into `ref` and moves it to one of its steps. A figure only answers a pointer, so `point` sends it
 * the event a hand at that place would. It shows its first step a moment after it is first scrolled to.
 */
export function useDrawing(figure: Figure, steps: { at: [x: number, y: number] }[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(-1);
  const point = useCallback((x: number, y: number) => send(ref.current!, "pointermove", x, y), []);
  const rest = useCallback(() => send(ref.current!, "pointerleave"), []);
  const pick = useCallback((n: number) => { setAt(n); point(...steps[n].at); }, [point, steps]);
  useEffect(() => {
    const el = ref.current!;
    HL.inject(document);
    const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, el);
    const drawn = figure.mount({ stage: el, svg, read: { textContent: null } }, figure.range[1]);
    let first = 0;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      first = window.setTimeout(() => pick(0), 700);
    });
    seen.observe(el);
    return () => { clearTimeout(first); seen.disconnect(); drawn.destroy(); svg.remove(); };
  }, [figure, pick]);
  return { ref, at, pick, point, rest };
}

/** Calls `run` now and as the project page scrolls or changes size. */
export function usePageScroll(ref: React.RefObject<HTMLElement | null>, run: (page: HTMLElement) => void) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    const page = ref.current!.closest<HTMLElement>(".page")!;
    const go = () => { if (ref.current) latest.current(page); }; // the page can still scroll while it is being taken away
    go();
    page.addEventListener("scroll", go, { passive: true });
    const resized = new ResizeObserver(go);
    resized.observe(page);
    return () => { page.removeEventListener("scroll", go); resized.disconnect(); };
  }, [ref]);
}

/** How far `el` has come up the page, from `a` to `b` as shares of its height, as 0 to 1. */
export function risen(el: HTMLElement, page: HTMLElement, a = 0.9, b = 0.35) {
  const r = el.getBoundingClientRect(), p = page.getBoundingClientRect();
  return clamp(span((r.top - p.top) / p.height, a, b));
}
