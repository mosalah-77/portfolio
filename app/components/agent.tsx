import { useEffect, useRef, useState } from "react";
import { award, newTab, pages, projects } from "../content";
import { makeBoard, makeMattress, questions } from "../stage/board";
import { risen, useDrawing, usePageScroll, type Figure } from "../stage/drawing";
import { clamp, el, prefersStill } from "../stage/math";

// The parts of the mattress agent's page that no other project has.

const [agent] = projects;

/** The words beside the agent's screen. On the sheet on the front page they are a picture of the page, so nothing in them is a link. */
export function AgentCopy({ live }: { live?: () => void }) {
  return (
    <div className="copy">
      {live ? <h1 className="agent-title">{agent.name}</h1> : <p className="agent-title">{agent.name}</p>}
      <p>{award.line}</p>
      <div className="won">{award.full}</div>
      {live && <dl className="spec agent-spec"><dt>Built with</dt><dd>{award.stack}</dd></dl>}
      <div className="acts">
        {live ? (
          <>
            <a className="a-btn zz" href={agent.demo} {...newTab}>Try the live agent<span aria-hidden="true">→</span></a>
            <a className="a-btn sec" href={award.certificate} {...newTab} onClick={(e) => { if (!e.metaKey && !e.ctrlKey) { e.preventDefault(); live(); } }}>See the certificate<span aria-hidden="true">→</span></a>
          </>
        ) : (
          <><div className="a-btn">Try the live agent<span>→</span></div><div className="a-btn sec">See the certificate<span>→</span></div></>
        )}
      </div>
      <p className="fine">{award.note}</p>
    </div>
  );
}

/** Letters rise from a button that has to do with sleep. */
function snore(e: React.MouseEvent) {
  const button = (e.target as Element).closest(".zz");
  if (!button || prefersStill()) return;
  [0, 1, 2].forEach((k) => setTimeout(() => {
    const z = el("span", "z", "z");
    z.setAttribute("aria-hidden", "true");
    z.style.setProperty("--dx", `${8 + k * 12}px`);
    z.style.fontSize = `${16 + k * 4}px`;
    button.append(z);
    setTimeout(() => z.remove(), 1050);
  }, k * 150));
}

/** The agent's own screen, live. Scrolling plays a sample fitting through it until someone taps an answer. */
export function AgentHead() {
  const track = useRef<HTMLDivElement>(null);
  const certificate = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const run = track.current!, head = run.firstElementChild as HTMLElement, fit = head.querySelector<HTMLElement>(".fit")!, copy = head.querySelector<HTMLElement>(".copy")!;
    const page = head.closest<HTMLElement>(".page")!, still = prefersStill(), board = makeBoard(fit, true);
    let goal = 0, at = 0, raf = 0, last = 0, tapped = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16.7;
      last = now;
      at += (goal - at) * (still ? 1 : 1 - Math.pow(0.86, dt / 16.667));
      if (Math.abs(goal - at) < 0.0004) at = goal;
      board.play(at);
      raf = at === goal ? 0 : requestAnimationFrame(frame);
      if (!raf) last = 0;
    };
    const scroll = () => {
      // an answer keeps the board in the visitor's hands until they scroll on
      if (board.playing) tapped = page.scrollTop;
      else if (Math.abs(page.scrollTop - tapped) > 40) { board.restart(); tapped = page.scrollTop; }
      const far = run.offsetHeight - page.clientHeight;
      goal = far > page.clientHeight ? clamp(page.scrollTop / far) : 0; // not pinned: the board waits to be tapped
      raf ||= requestAnimationFrame(frame);
    };
    const lay = () => {
      // On a phone the words scroll away and the screen stays, filling the window: --cph is how far the block rides up before it sticks.
      const css = getComputedStyle(head), one = css.gridTemplateColumns.trim().split(" ").length === 1;
      head.style.setProperty("--cph", one ? `${copy.offsetHeight + parseFloat(css.paddingTop) + parseFloat(css.rowGap) - 8}px` : "0px");
      board.layout();
    };
    lay();
    board.play(0);
    page.addEventListener("scroll", scroll, { passive: true });
    const resized = new ResizeObserver(lay);
    [page, fit, copy].forEach((box) => resized.observe(box));
    return () => { page.removeEventListener("scroll", scroll); resized.disconnect(); cancelAnimationFrame(raf); board.stop(); };
  }, []);
  return (
    <div className="agent-track" ref={track} onClick={snore}>
      <section className="agent-head" aria-label={agent.name}>
        <AgentCopy live={() => certificate.current!.showModal()} />
        <div className="fit" role="group" aria-label="The agent's screens, to try" />
      </section>
      <dialog ref={certificate} className="viewer cert" aria-label="Certificate">
        <img src={award.certificate} alt={award.certificateAlt} width="1400" height="991" loading="lazy" />
        <div><p>{award.certificateCaption}</p><button type="button" className="chip" onClick={() => certificate.current!.close()}>Close</button></div>
      </dialog>
    </div>
  );
}

const CARDS = [118, 140, 156, 172, 186, 202]; // how far down the drawing each question's card is
const Checks = ({ items }: { items: string[] }) => <ul className="agent-checks">{items.map((t) => <li key={t}>{t}</li>)}</ul>;

/**
 * How the agent works. Scrolling walks the drawing: the six cards lift one at a time, the mattress pulls apart and
 * closes, the slot is booked. The tabs and the drawing itself pick a step too.
 */
export function AgentHow({ figure, title }: { figure: Figure; title: React.ReactNode }) {
  const { steps, drawing } = pages.fitter;
  const pin = useRef<HTMLDivElement>(null), walked = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null);
  const mattress = useRef<ReturnType<typeof makeMattress>>(null);
  const [on, setOn] = useState(0);
  const [card, setCard] = useState(-1);
  const { ref, pick, point, rest } = useDrawing(figure, steps);
  const was = useRef({ step: -1, card: -2, open: false, on: 0 });

  useEffect(() => { (mattress.current = makeMattress(host.current!)).set(prefersStill() ? 1 : 0); }, []);
  function show(n: number, draw: boolean) {
    if (n !== was.current.on) {
      was.current.on = n;
      setOn(n);
      if (!prefersStill()) mattress.current?.set(n === 1 ? 1 : 0);
    }
    if (draw) pick(n);
  }
  usePageScroll(pin, (page) => {
    if (prefersStill()) return;
    const section = pin.current!.firstElementChild!, box = pin.current!.getBoundingClientRect(), r = section.getBoundingClientRect(), room = box.height - r.height, w = was.current;
    const t = room > 40 ? clamp((r.top - box.top) / room) : risen(walked.current!, page, 0.72, 0.06);
    const step = t < 0.4 ? 0 : t < 0.76 ? 1 : 2, lifted = step ? -1 : Math.min(5, Math.floor((t / 0.4) * 6)), open = step === 1 && t < 0.69;
    if (step !== w.step) { w.step = step; w.open = step === 1; show(step, step > 0); }
    if (lifted !== w.card) {
      w.card = lifted;
      setCard(lifted);
      if (lifted >= 0) { show(0, false); point(57, CARDS[lifted]); }
    }
    if (step === 1 && w.on === 1 && open !== w.open) { w.open = open; mattress.current?.set(open ? 1 : 0); if (open) pick(1); else rest(); }
  });
  const nearest = (e: React.PointerEvent | React.MouseEvent) => {
    const r = ref.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * 400, y = ((e.clientY - r.top) / r.height) * 320;
    const far = steps.map(({ at }) => (at[0] - x) ** 2 + (at[1] - y) ** 2);
    return far.indexOf(Math.min(...far));
  };

  return (
    <div className="how-pin" ref={pin}>
      <section className="section how">
        {title}
        <div className="section-body how-demo agent-how">
          <div ref={ref} className="drawing" data-hairline={figure.name} role="img" aria-label={drawing}
            onPointerMove={(e) => { if (e.isTrusted && e.pointerType !== "touch") show(nearest(e), false); }}
            onClick={(e) => show(nearest(e), true)} />
          <div className="agent-steps" ref={walked}>
            <div className="agent-tabs">
              {["Six questions", "The match", "The booking"].map((name, n) => <button key={name} type="button" aria-pressed={n === on} onClick={() => show(n, true)}><b>{n + 1}</b>{name}</button>)}
            </div>
            <div className="agent-panels">
              <div className={on === 0 ? "on" : undefined}>
                <p className="agent-lead">{steps[0].text}</p>
                <ol className="agent-questions">{questions.map((q, n) => <li key={q.key} className={n === card ? "now" : undefined}>{q.ask}</li>)}</ol>
              </div>
              <div className={on === 1 ? "on" : undefined}>
                <p className="agent-lead">{steps[1].text}</p>
                <div className="agent-match">
                  <div className="build agent-build" ref={host} aria-hidden="true" />
                  <div><span className="agent-note">The sample's match</span><b>10″ Organic Dunlop Latex Mattress</b><Checks items={["A soft comfort layer cushions shoulders and hips", "Latex moves air, which suits a hot sleeper", "Fits your budget"]} /></div>
                </div>
              </div>
              <div className={on === 2 ? "on" : undefined}>
                <p className="agent-lead">{steps[2].text}</p>
                <Checks items={["A calendar invite, with a reference to check or change the booking", "A confirmation email", "A row in the bookings sheet"]} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
