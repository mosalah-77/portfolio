import { useEffect, useId, useRef, useState } from "react";
import decoy from "../hairline/decoy";
import fitter from "../hairline/fitter";
import gallery from "../hairline/gallery";
import halves from "../hairline/halves";
import report from "../hairline/report";
import { projects } from "../projects";
import { living } from "../projects/oriel";
import { showAsText } from "../stage/as-text";
import { FIRST, makeBoard, type Board } from "../stage/board";
import { useDrawing, type Figure } from "../stage/drawing";
import { prefersStill } from "../stage/math";
import { Cleanup } from "./cleanup";

// Something to try under "How it works" on a project's page. Each one moves the step it has reached, and most have a line drawing that follows along.
// A project without one shows its steps as a list. To add one, write a component that takes the steps and put it in `figures` below.

type Try = (props: { steps: string[] }) => React.ReactNode;
type Points = [x: number, y: number][];

export const Chip = ({ go, ...props }: { go?: boolean } & React.ComponentProps<"button">) => <button type="button" className={go ? "chip go" : "chip"} {...props} />;
const Says = ({ children }: { children: string }) => <p className="says-line" aria-live="polite">{children}</p>;

/**
 * A press can take away the button that was pressed, and the keyboard's place with it. This puts it on the first button that came instead,
 * as soon as there is one. Spread it on the box the buttons are in.
 */
export function useKept() {
  const box = useRef<HTMLDivElement>(null), had = useRef(false);
  useEffect(() => {
    if (!had.current) return;
    if (document.activeElement !== document.body) return void (had.current = false); // it is somewhere already
    const next = box.current?.querySelector<HTMLElement>("button:not(:disabled)");
    if (next) { next.focus({ preventScroll: true }); had.current = false; }
  });
  return { ref: box, onClickCapture: () => { had.current = box.current!.contains(document.activeElement); } };
}

/** The three steps. The one that is being shown is marked, and pressing one shows it. */
export const Steps = ({ steps, at, pick }: { steps: string[]; at: number; pick?(n: number): void }) => (
  <ol className="steps">{steps.map((s, n) => <li key={s} aria-current={n === at ? "step" : undefined}>{pick ? <button type="button" onClick={() => pick(n)}>{s}</button> : <p>{s}</p>}</li>)}</ol>
);

/** A drawing, something to try beside it, and the steps under both. */
function Drawn({ figure, points, label, steps, children }: { figure: Figure; points: Points; label: string; steps: string[]; children(pick: (n: number) => void): React.ReactNode }) {
  const { ref, at, pick } = useDrawing(figure, useRef(points.map((p) => ({ at: p }))).current);
  return (
    <div className="try">
      <div ref={ref} className="drawing" data-hairline={figure.name} role="img" aria-label={label} />
      <div className="demo">{children(pick)}</div>
      <Steps steps={steps} at={at} pick={pick} />
    </div>
  );
}

// The mattress agent: its own screens. A sample fitting plays until someone taps an answer.
const LENGTH = 25000, STARTS = [FIRST, 0.74, 0.925]; // it begins at the first question, because the picture right above it is already the home screen
const SCENES = { home: 0, question: 0, wait: 1, match: 1, done: 2 };
const Fitting: Try = ({ steps }) => {
  const fit = useRef<HTMLDivElement>(null), board = useRef<Board>(undefined), p = useRef(STARTS[0]);
  const [at, setAt] = useState(0);
  const { ref, pick } = useDrawing(fitter, useRef<{ at: [number, number] }[]>([{ at: [57, 124] }, { at: [192, 167] }, { at: [326, 209] }]).current);
  useEffect(() => {
    const b = (board.current = makeBoard(fit.current!, true, (scene) => setAt(SCENES[scene]))), still = prefersStill();
    let raf = 0, last = 0, mine = true, seen = false, rest = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(64, now - last) : 16;
      last = now;
      if (b.playing && !mine) p.current = STARTS[0]; // they handed it back
      mine = b.playing;
      if (mine && !fit.current!.contains(document.activeElement)) { // with the keyboard inside it, the sample waits: moving on would take the tile away from under it
        if (p.current >= 1) { rest += dt; if (rest > 5000) { rest = 0; p.current = STARTS[0]; } } else p.current = Math.min(1, p.current + dt / LENGTH);
        b.play(p.current);
      }
      raf = requestAnimationFrame(frame);
    };
    const sized = new ResizeObserver(() => b.layout());
    sized.observe(fit.current!);
    b.layout();
    b.play(STARTS[0]);
    const near = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      cancelAnimationFrame(raf);
      last = 0;
      if (seen && !still) raf = requestAnimationFrame(frame);
    }, { threshold: 0.35 });
    near.observe(fit.current!);
    return () => { cancelAnimationFrame(raf); sized.disconnect(); near.disconnect(); b.stop(); };
  }, []);
  useEffect(() => { const t = setTimeout(() => pick(at), 50); return () => clearTimeout(t); }, [at, pick]);
  const show = (n: number) => { if (!board.current!.playing) board.current!.restart(); p.current = STARTS[n]; board.current!.play(STARTS[n]); pick(n); };
  return (
    <div className="try fitting">
      <div className="fit" ref={fit} role="group" aria-label="The agent's screens, to try" />
      <div className="beside">
        <div ref={ref} className="drawing" data-hairline={fitter.name} role="img" aria-label="Six answer cards in a stack, a mattress that pulls apart into its layers, and a calendar page where one slot is booked." />
        <Steps steps={steps} at={at} pick={show} />
      </div>
    </div>
  );
};

// Samepage: the client's side of the app, with its answer list.
const GREETING = "Hi Jackie. A few questions and I can put a quote together.";
const asks = [
  { ask: "What should the website do for the business?", answers: ["Take bookings online", "Show our prices", "Get more calls"] },
  { ask: "Who are you trying to reach?", answers: ["Drivers nearby", "Fleet managers", "New residents"] },
  { ask: "Which pages do you want?", answers: ["Home and Bookings", "Home, Services and Prices", "Just one page"] },
];
function Brief({ pick }: { pick(n: number): void }) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [approved, setApproved] = useState(false);
  const [says, setSays] = useState("");
  const log = useRef<HTMLDivElement>(null), kept = useKept();
  const n = answers.length, all = n === asks.length;
  useEffect(() => { log.current!.scrollTop = log.current!.scrollHeight; }, [n]);
  const answer = (a: string) => { setAnswers([...answers, a]); setSays(`Saved as version ${n + 1}.`); pick(0); };
  const state = (done: boolean, now: boolean) => (done ? "is-done" : now ? "is-now" : undefined);
  // the studio's seat once the answers are in, as in the app's Client and Studio switch
  const seat = all ? "Studio" : "Client";
  const [title, line] = approved ? ["Approved", `Work starts from version ${n}.`] : all ? ["Ready for review", `The studio checks version ${n}, then approves it.`] : [`${asks.length - n} ${asks.length - n === 1 ? "answer" : "answers"} to go`, "The studio can quote once the answers are in."];
  return (
    <div className="brief">
      <div className="sp-top">
        <span className="sp-mark" aria-hidden="true" />
        <b className="sp-name">Samepage</b>
        <span className="sp-project"><i aria-hidden="true">JA</i><span><b>Jackie's Auto Shop</b><small>New website, draft</small></span></span>
        <span className="sp-seat" aria-label={`Seen as the ${seat.toLowerCase()}`}>{["Client", "Studio"].map((x) => <span key={x} className={x === seat ? "on" : undefined}>{x}</span>)}</span>
      </div>
      <div className="sp-body">
        <div className="sp-thread">
          <div className="chat" ref={log} tabIndex={0} role="log" aria-label="Conversation">
            <p>{GREETING}</p>
            {asks.slice(0, n + 1).map((q, k) => [<p key={q.ask}>{q.ask}</p>, answers[k] && <p key={`${q.ask} answer`} className="me">{answers[k]}</p>])}
          </div>
          <div className="sp-composer">
            <div className="chips" {...kept}>
              {!all && asks[n].answers.map((a) => <Chip key={a} onClick={() => answer(a)}>{a}</Chip>)}
              {all && !approved && <Chip onClick={() => { setSays(`Turned back. The server already has version ${n}.`); pick(1); }}>Send the same save again</Chip>}
              {all && !approved && <Chip go onClick={() => { setSays(`Approved. The handoff reads version ${n}.`); setApproved(true); pick(2); }}>{`Approve version ${n}`}</Chip>}
              {approved && <Chip onClick={() => { setAnswers([]); setApproved(false); setSays(""); pick(0); }}>Start over</Chip>}
            </div>
            <Says>{says}</Says>
          </div>
        </div>
        <div className="sp-panel">
          <p className="sp-card"><small>{n ? `Jackie's Auto Shop, version ${n}` : "Jackie's Auto Shop, new brief"}</small><b>{title}</b><span>{line}</span></p>
          <ol className="sp-stages">
            <li className={state(all, !all)}>Jackie answers<ul>{["Goal", "Audience", "Pages"].map((name, k) => <li key={name} className={state(k < n, k === n)}>{name}</li>)}</ul></li>
            <li className={state(approved, all && !approved)}>Studio reviews</li>
            <li className={state(approved, false)}>Approved, work starts</li>
          </ol>
        </div>
      </div>
      <p className="note">Three of the app's six questions, with made-up answers.</p>
    </div>
  );
}

// Oriel & Reed: the site's own room filter over a row of photos, and its image viewer.
const photos = (() => {
  const p = projects.find((x) => x.slug === "oriel-and-reed")!, [olive, kitchen, bedroom] = p.sections[0].pictures!;
  return [{ ...living, title: "Cream living room", room: "Sitting" }, { ...olive, title: "Olive sitting room", room: "Sitting" }, { ...kitchen, title: "Timber kitchen", room: "Kitchen" }, { ...bedroom, title: "Linen bedroom", room: "Bedroom" }];
})();
function Rooms({ pick }: { pick(n: number): void }) {
  const [room, setRoom] = useState("All rooms");
  const [open, setOpen] = useState(photos[0]);
  const viewer = useRef<HTMLDialogElement>(null);
  const shown = photos.filter((p) => room === "All rooms" || p.room === room);
  return (
    <div className="rooms">
      <div className="tabs" role="group" aria-label="Filter by room">
        {["All rooms", "Sitting", "Kitchen", "Bedroom"].map((r, k) => <button key={r} type="button" aria-pressed={r === room} onClick={() => { setRoom(r); pick(k ? 1 : 0); }}>{r}</button>)}
      </div>
      <div className="thumbs">
        {shown.map((p) => (
          <button key={p.title} type="button" onPointerEnter={() => { new Image().src = `/img/${p.name}.webp`; }} onClick={() => { setOpen(p); viewer.current!.showModal(); pick(2); }} aria-label={`Open ${p.title}`}>
            <img src={`/img/${p.name}-small.webp`} width={p.width} height={p.height} alt="" loading="lazy" /><span>{p.title}</span>
          </button>
        ))}
      </div>
      <Says>{`${shown.length} of 4 photos shown.`}</Says>
      <dialog ref={viewer} className="viewer" aria-label={open.title} onClick={(e) => { if (e.target === e.currentTarget) viewer.current!.close(); }}>
        <img key={open.name} src={`/img/${open.name}.webp`} width={open.width} height={open.height} alt={open.title} loading="lazy" style={{ "--ratio": open.width / open.height, backgroundImage: `url(/img/${open.name}-small.webp)` } as React.CSSProperties} />
        <div><p>{open.title}</p><button type="button" className="chip" onClick={() => viewer.current!.close()}>Close</button></div>
      </dialog>
    </div>
  );
}

// FixCity: one report on the app's screen, and whose turn it is.
const roles = ["Resident", "Staff", "District"];
const stages = projects.find((x) => x.slug === "fixcity")!.sections[0].facts!;
const turns = [
  { act: "Report the problem", by: 0, else: "Only a resident reports a problem." },
  { act: "Hand it to the district", by: 1, else: "Only staff can hand a report to the district." },
  { act: "Start the repair", by: 2, else: "Only the district can start a repair." },
  { act: "Close it with a note and a photo", by: 2, else: "Only the district can close a report." },
];
function Report({ pick }: { pick(n: number): void }) {
  const [role, setRole] = useState(0);
  const [done, setDone] = useState(0); // how many of the four stages the report has reached
  const [says, setSays] = useState("");
  const turn = turns[done];
  const act = () => {
    if (!turn) { setDone(0); setRole(0); setSays("A new report."); return; }
    if (role !== turn.by) return setSays(turn.else);
    setDone(done + 1);
    setSays(`${stages[done][0]}. ${stages[done][1]}`);
    pick(turn.by);
  };
  return (
    <div className="report">
      <div className="fc-roles"><span>Signed in as</span><div className="chips">{roles.map((r, k) => <Chip key={r} aria-pressed={k === role} onClick={() => setRole(k)}>{r}</Chip>)}</div></div>
      <div className="fc-screen">
        <div className="fc-top"><b>FixCity</b><span>One report, made up for this page</span></div>
        <h3>A broken streetlight</h3>
        <ol className="stages">{stages.map(([name], k) => <li key={name} className={k < done ? "lit" : undefined}>{name}</li>)}</ol>
        <Chip go onClick={act}>{turn?.act ?? "Report another"}</Chip>
        <Says>{says}</Says>
      </div>
    </div>
  );
}

// The honeypot: the attacker's terminal beside what the log keeps.
const weak = new Set(["123456", "12345678", "password", "admin", "root", "toor"]);
const replies = new Map([["whoami", "root"], ["cat /etc/shadow", "cat: /etc/shadow: No such file or directory"], ["pwd", "/root"], ["hostname", "ubuntu"], ["ls", ""]]);
type Entry = { id: number; kind: string; text: string; note?: string };
function Shell({ pick }: { pick(n: number): void }) {
  const input = useId(), count = useRef(2), kept = useKept();
  const [inside, setInside] = useState(false);
  const [seen, setSeen] = useState([{ id: 0, text: "$ ssh -p 2222 root@127.0.0.1" }]);
  const [log, setLog] = useState<Entry[]>([{ id: 1, kind: "ready", text: "listening on 127.0.0.1:2222" }]);
  const prompt = inside ? "root@ubuntu:~#" : "root@127.0.0.1's password:", keep = 9; // lines of each side that stay
  const print = (...lines: string[]) => setSeen((s) => [...s, ...lines.filter(Boolean).map((text) => ({ id: count.current++, text }))].slice(-keep));
  const note = (kind: string, text: string, more?: string) => setLog((l) => [...l, { id: count.current++, kind, text, note: more }].slice(-keep));
  function run(raw: string) {
    const typed = raw.trim().slice(0, 40);
    if (!typed) return;
    if (inside) {
      note("command", typed);
      if (typed === "exit") setInside(false);
      print(`${prompt} ${typed}`, typed === "exit" ? "logout" : replies.get(typed) ?? `${typed.split(" ")[0]}: command not found`);
      pick(2);
    } else {
      const ok = weak.has(typed), line = `${prompt} ${"•".repeat(Math.min(typed.length, 12))}`;
      note("login", `root / ${typed}`, ok ? "let in" : "refused");
      if (ok) { setInside(true); print(line); } else print(line, "Permission denied, please try again.");
      pick(ok ? 1 : 0);
    }
  }
  return (
    <div className="shell">
      <div className="log">
        <figure>
          <figcaption>What the visitor sees</figcaption>
          <ol>{seen.map((l) => <li key={l.id}>{l.text}</li>)}</ol>
          <form onSubmit={(e) => { e.preventDefault(); const box = e.currentTarget.elements[0] as HTMLInputElement; run(box.value); box.value = ""; }}>
            <label htmlFor={input}>{prompt}</label>
            <input id={input} type="text" maxLength={40} autoComplete="off" autoCapitalize="off" spellCheck={false} />
          </form>
        </figure>
        <figure>
          <figcaption>What the log keeps</figcaption>
          <ol aria-live="polite">{log.map((e) => <li key={e.id}><b>{e.kind}</b> {e.text}{e.note && <i> {e.note}</i>}</li>)}</ol>
        </figure>
      </div>
      <div className="chips" {...kept}>{(inside ? ["whoami", "cat /etc/shadow", "sudo reboot", "exit"] : ["nope", "letmein", "123456", "toor"]).map((t) => <Chip key={t} onClick={() => run(t)}>{t}</Chip>)}</div>
      <p className="note">A redrawing of the decoy for this page. Type a password, or press one. Nothing you type leaves your browser.</p>
    </div>
  );
}

/** `picture` can do something with the picture at the top of the page, and returns how to stop it. */
export const figures: Record<string, { hint: string; Try: Try; picture?(box: HTMLElement): () => void }> = {
  "mattress-fitting-agent": { hint: "Answer the six questions, or watch a sample fitting.", Try: Fitting },
  "crm-cleanup": { hint: "Decide three matches, then let n8n write them. You can crash it halfway.", Try: Cleanup },
  samepage: {
    hint: "Answer as the client, then approve as the studio.",
    Try: ({ steps }) => <Drawn figure={halves} points={[[139, 160], [194, 178], [262, 92]]} steps={steps} label="One page cut in two: the studio's questions on one half, the client's answers on the other, and the approval seal over the page.">{(pick) => <Brief pick={pick} />}</Drawn>,
  },
  "oriel-and-reed": {
    hint: "Filter the gallery, then open a photo.",
    Try: ({ steps }) => <Drawn figure={gallery} points={[[192, 240], [211, 74], [211, 158]]} steps={steps} label="The gallery as a slab with a row of room labels and framed photos. One frame comes off the wall towards you.">{(pick) => <Rooms pick={pick} />}</Drawn>,
  },
  fixcity: {
    hint: "Move one report through all three roles.",
    Try: ({ steps }) => <Drawn figure={report} points={[[113, 152], [174, 183], [236, 213]]} steps={steps} label="A phone with three buttons, one for each role, and a report that moves from one to the next.">{(pick) => <Report pick={pick} />}</Drawn>,
  },
  "ssh-honeypot": {
    hint: "Guess a password, then type a command.",
    picture: showAsText,
    Try: ({ steps }) => <Drawn figure={decoy} points={[[80, 150], [200, 150], [320, 150]]} steps={steps} label="A server cabinet that turns out to be a painted flat, with a recorder running behind it.">{(pick) => <Shell pick={pick} />}</Drawn>,
  },
};
