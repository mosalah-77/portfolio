import { useScroll } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { HL } from "../hairline/kernel.js";
import { useMotionOn, useRange } from "../motion";

/** A drawing in the Hairline figure format: see app/hairline. */
export type Figure = {
  name: string;
  range: number[];
  mount: (to: { stage: HTMLElement; svg: SVGElement; read: { textContent: string | null } }, value: number) => { set: (value: number) => void; destroy: () => void };
};

/**
 * One step: its sentence, and where the pointer would be in the figure's 400 by 320 drawing to show it.
 * `at: null` is the figure at rest. `value` is the figure's own strength for this step, when it differs from the default.
 */
export type Step = { text: string; at: [number, number] | null; value?: number };

const noop = () => () => {};
const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

/**
 * A line drawing with three steps under it. Picking a step moves the drawing to that stage.
 * A figure only answers a pointer, so a step sends it the pointer event a hand at that point would.
 */
export function HowItWorks({ figure, label, steps }: { figure: Figure; label: string; steps: Step[] }) {
  const js = useHydrated();
  const on = useMotionOn();
  const [at, setAt] = useState(0);
  const [said, setSaid] = useState("");
  const stage = useRef<HTMLDivElement>(null);
  const drawn = useRef<ReturnType<Figure["mount"]> | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = stage.current!;
    HL.inject(document);
    const svg = HL.mk("svg", { viewBox: "0 0 400 320", "aria-hidden": "true" }, el);
    drawn.current = figure.mount({ stage: el, svg, read: { textContent: null } }, figure.range[1]);
    return () => {
      drawn.current?.destroy();
      drawn.current = null;
      svg.remove();
    };
  }, [figure]);

  useEffect(() => {
    const el = stage.current!;
    const step = steps[at];
    const show = () => {
      drawn.current?.set(step.value ?? figure.range[1]);
      const r = el.getBoundingClientRect();
      const [x, y] = step.at ?? [0, 0];
      el.dispatchEvent(
        step.at
          ? new PointerEvent("pointermove", { clientX: r.left + (x / 400) * r.width, clientY: r.top + (y / 320) * r.height, pointerType: "mouse" })
          : new PointerEvent("pointerleave", { pointerType: "mouse" }),
      );
    };
    show();
    // The figure follows a real pointer, then goes back to the step once the pointer has left it.
    let back = 0;
    const leave = (e: PointerEvent) => {
      if (!e.isTrusted) return;
      clearTimeout(back);
      back = window.setTimeout(show, e.pointerType === "mouse" ? 500 : 1600);
    };
    const enter = () => clearTimeout(back);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerenter", enter);
    return () => {
      clearTimeout(back);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerenter", enter);
    };
  }, [at, steps, figure]);

  const pick = (i: number, focus = false) => {
    const n = (i + steps.length) % steps.length;
    setAt(n);
    setSaid(`Step ${n + 1} of ${steps.length}: ${steps[n].text}`);
    if (focus) buttons.current[n]?.focus();
  };
  const keys = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: steps.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(to, true);
  };

  return (
    <section className="hiw" aria-labelledby="hiw-title">
      <h2 id="hiw-title">How it works</h2>
      <Mask on={on}>
        <div ref={stage} className="hiw-figure" data-hairline={figure.name} role="img" aria-label={label} />
        <ol className="hiw-steps" onKeyDown={js ? keys : undefined}>
          {steps.map((s, i) => (
            <li key={i}>
              {js ? (
                <button
                  type="button"
                  ref={(b) => { buttons.current[i] = b; }}
                  aria-current={i === at ? "step" : undefined}
                  tabIndex={i === at ? 0 : -1}
                  onClick={() => pick(i)}
                >
                  <span className="hiw-n" aria-hidden="true">{i + 1}</span>
                  {s.text}
                </button>
              ) : (
                <p><span className="hiw-n" aria-hidden="true">{i + 1}</span>{s.text}</p>
              )}
            </li>
          ))}
        </ol>
        <p className="sr" aria-live="polite">{said}</p>
      </Mask>
    </section>
  );
}

/** Opens the block from a thin line to its full height as it scrolls in. Plain without motion. */
function Mask({ on, children }: { on: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: t } = useScroll({ target: ref, offset: ["start 0.95", "start 0.4"] });
  const clipPath = useRange(t, [0, 1], ["inset(49.8% 0% 49.8% 0%)", "inset(0% 0% 0% 0%)"]);
  const edge = useRange(t, [0, 1], ["49.8%", "0%"]);
  const fade = useRange(t, [0.85, 1], [1, 0]);
  return (
    <div className="hiw-mask" ref={ref}>
      <m.div className="hiw-panel" style={on ? { clipPath } : undefined}>{children}</m.div>
      {on && (
        <>
          <m.span className="hiw-edge" aria-hidden="true" style={{ top: edge, opacity: fade }} />
          <m.span className="hiw-edge" aria-hidden="true" style={{ bottom: edge, opacity: fade }} />
        </>
      )}
    </div>
  );
}
