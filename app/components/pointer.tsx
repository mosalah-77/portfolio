import { useEffect, useRef } from "react";
import { hasMouse, prefersStill } from "../stage/math";

/** The mouse pointer, drawn in the shape and colours of the project on screen. It follows the hand exactly; pointer.css does the rest. */
export function Pointer() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!hasMouse() || prefersStill()) return;
    const el = root.current!, at = el.firstElementChild as HTMLElement, html = document.documentElement;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const d = devicePixelRatio || 1;
      at.style.transform = `translate3d(${Math.round(e.clientX * d) / d}px, ${Math.round(e.clientY * d) / d}px, 0)`;
      el.classList.add("live");
      html.classList.add("own-pointer");
    };
    // Classes on the pointer itself: the same rules as `html:has(a:hover)` made the browser restyle the whole page on every hover.
    const over = (e: Event) => {
      const on = e.target as Element, link = !!on.closest("a, button");
      el.classList.toggle("over", link);
      el.classList.toggle("away", !!on.closest("input, video, dialog"));
      if (!link) el.classList.remove("down");
    };
    const press = () => el.classList.toggle("down", el.classList.contains("over"));
    const release = () => el.classList.remove("down");
    const leave = () => el.classList.remove("live");
    addEventListener("pointermove", move);
    addEventListener("pointerover", over);
    addEventListener("pointerdown", press);
    addEventListener("pointerup", release);
    html.addEventListener("pointerleave", leave);
    return () => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerover", over);
      removeEventListener("pointerdown", press);
      removeEventListener("pointerup", release);
      html.removeEventListener("pointerleave", leave);
      html.classList.remove("own-pointer");
    };
  }, []);
  return (
    <div className="pointer" ref={root} aria-hidden="true">
      <div className="pointer-at"><i>
        <svg className="point-square" width="12" height="12"><rect x="0.75" y="0.75" width="10.5" height="10.5" /></svg>
        <svg className="point-bubble" width="18" height="17"><path d="M2.5.75h13a1.75 1.75 0 0 1 1.75 1.75v8a1.75 1.75 0 0 1-1.75 1.75H8.5l-4.25 3.75v-3.75H2.5A1.75 1.75 0 0 1 .75 10.5v-8A1.75 1.75 0 0 1 2.5.75z" /></svg>
        <svg className="point-diamond" width="16" height="16"><path d="M8 1.2 14.8 8 8 14.8 1.2 8z" /></svg>
        <svg className="point-pin" width="16" height="20"><path d="M8 18.6S1.25 12 1.25 7.6a6.75 6.75 0 0 1 13.5 0C14.75 12 8 18.6 8 18.6z" /><circle cx="8" cy="7.4" r="2.2" /></svg>
        <svg className="point-block" width="10" height="17"><rect x="0.75" y="0.75" width="8.5" height="15.5" /></svg>
      </i></div>
    </div>
  );
}
