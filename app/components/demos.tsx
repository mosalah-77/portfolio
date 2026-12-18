import { useEffect, useId, useRef, useState } from "react";
import { fixcityStages, pictures } from "../content";
import type { ProjectId } from "../themes";

// One thing to try on each project's page. Every action also moves that page's drawing to the matching step: `pick`.
type Demo = (props: { pick(step: number): void }) => React.ReactNode;

const Chip = ({ go, ...props }: { go?: boolean } & React.ComponentProps<"button">) => <button type="button" className={go ? "chip go" : "chip"} {...props} />;
const Says = ({ children }: { children: string }) => <p className="demo-says" aria-live="polite">{children}</p>;

// Samepage: the client's side of the app, with its answer list
const GREETING = "Hi Jackie. A few questions and I can put a quote together.";
const briefQuestions = [
  { ask: "What should the website do for the business?", answers: ["Take bookings online", "Show our prices", "Get more calls"] },
  { ask: "Who are you trying to reach?", answers: ["Drivers nearby", "Fleet managers", "New residents"] },
  { ask: "Which pages do you want?", answers: ["Home and Bookings", "Home, Services and Prices", "Just one page"] },
];
const Brief: Demo = ({ pick }) => {
  const [answers, setAnswers] = useState<string[]>([]);
  const [approved, setApproved] = useState(false);
  const [says, setSays] = useState("");
  const log = useRef<HTMLDivElement>(null);
  const n = answers.length, all = n === briefQuestions.length;
  useEffect(() => { log.current!.scrollTop = log.current!.scrollHeight; }, [n]);
  const answer = (a: string) => { setAnswers([...answers, a]); setSays(`Saved as version ${n + 1}.`); pick(0); };
  const state = (k: number, done: boolean, now: boolean) => (done ? "is-done" : now ? "is-now" : undefined);
  return (
    <div className="demo brief-demo">
      <div className="sp-top"><b>Jackie's Auto Shop</b><span>New website, draft</span></div>
      <div className="sp-body">
        <div className="sp-main">
          <div className="chat" ref={log} tabIndex={0} role="log" aria-label="Conversation">
            <p>{GREETING}</p>
            {briefQuestions.slice(0, n + 1).map((q, k) => [<p key={q.ask}>{q.ask}</p>, answers[k] && <p key={`${q.ask} answer`} className="me">{answers[k]}</p>])}
          </div>
          <div className="chips">
            {!all && briefQuestions[n].answers.map((a, k) => <Chip key={k} onClick={() => answer(a)}>{a}</Chip>)}
            {all && !approved && <Chip key={0} onClick={() => { setSays(`Turned back. The server already has version ${n}.`); pick(1); }}>Send the same save again</Chip>}
            {all && !approved && <Chip key={1} go onClick={() => { setSays(`Approved. The handoff reads version ${n}.`); setApproved(true); pick(2); }}>{`Approve version ${n}`}</Chip>}
            {approved && <Chip key={1} onClick={() => { setAnswers([]); setApproved(false); setSays(""); pick(0); }}>Start over</Chip>}
          </div>
          <Says>{says}</Says>
        </div>
        <ol className="sp-side">
          {["Goal", "Audience", "Pages"].map((name, k) => <li key={name} className={state(k, k < n, k === n)}>{name}</li>)}
          <li className={state(3, approved, all)}>Studio reviews</li>
          <li className={state(4, approved, false)}>Approved, work starts</li>
        </ol>
      </div>
      <p className="footnote">Three of the app's six questions, with made-up answers.</p>
    </div>
  );
};

// Oriel & Reed: the site's own room filter over a row of photos
const photos = [
  { ...pictures.living, title: "Cream living room", room: "Sitting" },
  { ...pictures.olive, title: "Olive sitting room", room: "Sitting" },
  { ...pictures.kitchen, title: "Timber kitchen", room: "Kitchen" },
  { ...pictures.bedroom, title: "Linen bedroom", room: "Bedroom" },
];
const Rooms: Demo = ({ pick }) => {
  const [room, setRoom] = useState("All rooms");
  const [open, setOpen] = useState(photos[0]);
  const viewer = useRef<HTMLDialogElement>(null);
  const shown = photos.filter((p) => room === "All rooms" || p.room === room);
  return (
    <div className="demo rooms-demo">
      <div className="room-tabs" role="group" aria-label="Filter by room">
        {["All rooms", "Sitting", "Kitchen", "Bedroom"].map((r, k) => <Chip key={r} aria-pressed={r === room || undefined} onClick={() => { setRoom(r); pick(k ? 1 : 0); }}>{r}</Chip>)}
      </div>
      <div className="thumbs">
        {photos.map((p) => (
          <button key={p.title} type="button" className="thumb" hidden={!shown.includes(p)} aria-label={`Open ${p.title}`} onClick={() => { setOpen(p); viewer.current!.showModal(); pick(2); }}>
            <img src={p.src} srcSet={p.srcSet} sizes="(max-width: 800px) 22vw, 10vw" width={p.width} height={p.height} alt="" loading="lazy" /><span>{p.title}</span>
          </button>
        ))}
      </div>
      <Says>{`${shown.length} of 4 photos shown.`}</Says>
      <dialog ref={viewer} className="viewer" aria-label={open.title}>
        <img src={open.src} width={open.width} height={open.height} alt={open.title} loading="lazy" />
        <div><p>{open.title}</p><Chip onClick={() => viewer.current!.close()}>Close</Chip></div>
      </dialog>
    </div>
  );
};

// FixCity: one report on the app's screen, and whose turn it is
const roles = ["Resident", "Staff", "District"];
const turns = [
  { act: "Report the problem", by: 0, else: "Only a resident reports a problem." },
  { act: "Hand it to the district", by: 1, else: "Only staff can hand a report to the district." },
  { act: "Start the repair", by: 2, else: "Only the district can start a repair." },
  { act: "Close it with a note and a photo", by: 2, else: "Only the district can close a report." },
];
const Report: Demo = ({ pick }) => {
  const [role, setRole] = useState(0);
  const [done, setDone] = useState(0); // how many of the four stages the report has reached
  const [says, setSays] = useState("");
  const turn = turns[done];
  const act = () => {
    if (!turn) { setDone(0); setSays("A new report."); return; }
    if (role !== turn.by) return setSays(turn.else);
    setDone(done + 1);
    setSays(`${fixcityStages[done].name}. ${fixcityStages[done].text}`);
    pick(turn.by);
  };
  return (
    <div className="demo report-demo">
      <div className="fc-roles"><span>Signed in as</span><div className="chips">{roles.map((r, k) => <Chip key={r} aria-pressed={k === role || undefined} onClick={() => setRole(k)}>{r}</Chip>)}</div></div>
      <div className="fc-screen">
        <div className="fc-hd"><b>FixCity</b><span>One report</span></div>
        <p className="report-title">A broken streetlight</p>
        <p className="fc-meta">Made-up details, for this page.</p>
        <ol className="report-stages">{fixcityStages.map((s, k) => <li key={s.name} className={k < done ? "lit" : undefined}>{s.name}</li>)}</ol>
        <Chip go onClick={act}>{turn?.act ?? "Report another"}</Chip>
        <Says>{says}</Says>
      </div>
    </div>
  );
};

// The honeypot: the attacker's terminal beside what the log keeps
const weak = new Set(["123456", "password", "admin", "root", "toor"]);
const replies = new Map([["whoami", "root"], ["cat /etc/shadow", "cat: /etc/shadow: No such file or directory"]]);
type Entry = { id: number; kind: string; text: string; note?: string };
const Shell: Demo = ({ pick }) => {
  const input = useId();
  const count = useRef(2);
  const [inside, setInside] = useState(false);
  const [seen, setSeen] = useState([{ id: 0, text: "$ ssh -p 2222 root@127.0.0.1" }]);
  const [log, setLog] = useState<Entry[]>([{ id: 1, kind: "ready", text: "listening on 127.0.0.1:2222" }]);
  const prompt = inside ? "root@ubuntu:~#" : "root@127.0.0.1's password:";
  const keep = 9; // lines of each side that stay
  const print = (...lines: string[]) => setSeen((s) => [...s, ...lines.map((text) => ({ id: count.current++, text }))].slice(-keep));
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
    <div className="demo shell-demo">
      <div className="session">
        <figure>
          <figcaption>What the visitor sees</figcaption>
          <ol>{seen.map((l) => <li key={l.id}>{l.text}</li>)}</ol>
          <form onSubmit={(e) => { e.preventDefault(); const box = e.currentTarget.elements[0] as HTMLInputElement; run(box.value); box.value = ""; }}>
            <label htmlFor={input}>{prompt}</label>
            <input id={input} type="text" maxLength={40} autoComplete="off" autoCapitalize="off" spellCheck={false} />
          </form>
        </figure>
        <figure className="is-log">
          <figcaption>What the log keeps</figcaption>
          <ol aria-live="polite">{log.map((e) => <li key={e.id}><b>{e.kind}</b> {e.text}{e.note && <i> {e.note}</i>}</li>)}</ol>
        </figure>
      </div>
      <div className="chips">{["nope", "123456", "whoami", "cat /etc/shadow", "exit"].map((t) => <Chip key={t} onClick={() => run(t)}>{t}</Chip>)}</div>
      <p className="footnote">A redrawing of the decoy for this page. Type a password, or press one. Nothing you type leaves your browser.</p>
    </div>
  );
};

export const demos: Record<Exclude<ProjectId, "fitter">, Demo> = { samepage: Brief, oriel: Rooms, fixcity: Report, honeypot: Shell };
