import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Chip, Steps, useKept } from ".";

// CRM Cleanup, drawn like the tool itself: two records, joined by wires into one, on their way to the two systems.
// The people are from the tool's own made-up list B, and the log says what the real run said.

type Row = { id: string; name?: string; arabic?: string; email?: string; phone: string; course: string };
type Pair = { who: string; why: string; shared: (keyof Row)[]; a: Row; b: Row; one: Row };
const pairs: Pair[] = [
  {
    who: "Mohammed Ahmed", why: "Same phone and a matching name, once in Arabic and once in English.", shared: ["phone"],
    a: { id: "B-002", arabic: "محمد أحمد", email: "mohamed.ahmed.1002@example.com", phone: "٠١٠٠٠٠٠٢٠٠٢", course: "Excel Basics" },
    b: { id: "B-026", name: "Mohammed Ahmed", phone: "01000002002", course: "Excel Basics" },
    one: { id: "B-002", name: "Mohammed Ahmed", arabic: "محمد أحمد", email: "mohamed.ahmed.1002@example.com", phone: "+201000002002", course: "Excel Basics" },
  },
  {
    who: "Salma Nabil", why: "Same phone but different names. They may be relatives, or share an office.", shared: ["phone"],
    a: { id: "B-005", name: "Mariam Nabil", arabic: "مريم نبيل", phone: "01000002005", course: "Business English" },
    b: { id: "B-031", name: "Salma Nabil", arabic: "سلمى نبيل", email: "salma.nabil@example.com", phone: "01000002005", course: "IELTS Prep" },
    one: { id: "B-031", name: "Salma Nabil", arabic: "سلمى نبيل", email: "salma.nabil@example.com", phone: "+201000002005", course: "IELTS Prep" },
  },
  {
    who: "Ziad Fawzy", why: "Same email and phone and a matching name.", shared: ["email", "phone"],
    a: { id: "B-006", arabic: "زياد فوزي", email: "ziad.fawzy.1006@example.com", phone: "01000002006", course: "Excel Basics" },
    b: { id: "B-033", name: "Ziad Fawzy", email: "ziad.fawzy.1006@example.com", phone: "01000002006", course: "Excel Basics" },
    one: { id: "B-033", name: "Ziad Fawzy", arabic: "زياد فوزي", email: "ziad.fawzy.1006@example.com", phone: "+201000002006", course: "Excel Basics" },
  },
];
const FIELDS = [["name", "Name"], ["arabic", "Arabic name"], ["email", "Email"], ["phone", "Phone"], ["course", "Course"]] as const;

function Card({ row, title, shared = [], one }: { row: Row; title: string; shared?: (keyof Row)[]; one?: boolean }) {
  return (
    <div className={one ? "node one" : "node"}>
      <h3>{title}{one && <span>Saved as {row.id}</span>}</h3>
      <dl>{FIELDS.map(([k, label]) => <div key={k}><dt>{label}</dt><dd className={shared.includes(k) ? "same" : undefined} dir="auto">{row[k] ?? "None"}</dd></div>)}</dl>
    </div>
  );
}

/** Draws a wire from the right side of one node to the left side of another, for each pair of selectors. */
function useWires(box: React.RefObject<HTMLElement | null>, joins: [from: string, to: string][], changed: unknown) {
  const [wires, setWires] = useState<string[]>([]);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const all = el.getBoundingClientRect();
      setWires(joins.flatMap(([from, to]) => {
        const a = el.querySelector(from)?.getBoundingClientRect(), b = el.querySelector(to)?.getBoundingClientRect();
        if (!a || !b || b.left < a.right) return [];
        const [x, y, u, v] = [a.right - all.left, a.top + a.height / 2 - all.top, b.left - all.left, b.top + b.height / 2 - all.top], bend = (u - x) / 2;
        return [`M${x} ${y}C${x + bend} ${y} ${u - bend} ${v} ${u} ${v}`];
      }));
    };
    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(el);
    return () => sized.disconnect();
  }, [box, changed]);
  return wires;
}

type Line = { id: number; text: string; kind?: "hot" | "good" };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Cleanup({ steps }: { steps: string[] }) {
  const [at, setAt] = useState(0); // the pair on screen
  const [same, setSame] = useState<Pair[]>([]);
  const [phase, setPhase] = useState<"review" | "ready" | "writing" | "crashed" | "written" | "undoing">("review");
  const [crash, setCrash] = useState(false);
  const [written, setWritten] = useState(0);
  const [log, setLog] = useState<Line[]>([]);
  const box = useRef<HTMLDivElement>(null), run = useRef(0), lines = useRef(0), kept = useKept();
  const review = phase === "review", pair = pairs[at], all = same.length, live = phase === "writing" || phase === "undoing";
  const wires = useWires(box, review ? [[".in .node:first-child", ".mid .node"], [".in .node + .node", ".mid .node"], [".mid .node", ".out .node:first-child"], [".mid .node", ".out .node + .node"]] : [[".in .node", ".mid .node"], [".mid .node", ".out .node:first-child"], [".mid .node", ".out .node + .node"]], `${phase} ${at}`);
  useEffect(() => () => { run.current = -1; }, []);

  const say = (text: string, kind?: Line["kind"]) => setLog((l) => [...l, { id: lines.current++, text, kind }]);
  const decide = (yes: boolean) => {
    if (yes) setSame([...same, pair]);
    if (at < pairs.length - 1) setAt(at + 1); else setPhase("ready");
  };
  /** Writes the approved people one at a time. After a crash it goes on from the last one. */
  async function write(restarted = false) {
    const mine = ++run.current, gone = () => run.current !== mine, from = restarted ? all - 1 : 0;
    setPhase("writing");
    if (!restarted) { setLog([]); say(`You approved ${all} ${all === 1 ? "match" : "matches"}. Waiting for n8n to collect the job.`); } else say("Restart asked for. Waiting for n8n to collect the job.");
    await wait(900);
    if (gone()) return;
    say("n8n collected the job.");
    for (let i = from; i < all; i++) {
      await wait(1000);
      if (gone()) return;
      const { who } = same[i];
      if (restarted) say(`${who}: both systems already hold these values, so nothing was written twice.`, "good");
      else if (crash && i === all - 1) {
        setPhase("crashed");
        return say(`Pretend crash: n8n wrote ${who} and stopped before it could report back.`, "hot");
      } else say(`${who}: 2 Airtable records updated, HubSpot contact created.`);
      setWritten(i + 1);
    }
    await wait(600);
    if (gone()) return;
    say(`Finished: ${all} of ${all} written.`, "good");
    setPhase("written");
  }
  async function undo() {
    const mine = ++run.current;
    setPhase("undoing");
    setLog([]);
    say(`Undo asked for ${all} ${all === 1 ? "person" : "people"}. Newest change first.`);
    for (let i = all - 1; i >= 0; i--) {
      await wait(1000);
      if (run.current !== mine) return;
      say(`${same[i].who}: 2 Airtable records updated, HubSpot contact removed.`);
      setWritten(i);
    }
    await wait(600);
    if (run.current !== mine) return;
    say("The old values are back.", "good");
    setPhase("ready");
  }
  const again = () => { run.current++; setAt(0); setSame([]); setWritten(0); setLog([]); setPhase("review"); };
  const step = review ? 0 : phase === "undoing" || (phase === "ready" && log.length) ? 2 : 1;
  const title = review ? "Is this the same student?" : phase === "undoing" ? "Putting the old values back" : phase === "ready" ? !all ? "Nothing to write" : `${all} ${all === 1 ? "match is" : "matches are"} ready to write` : `${written} of ${all} written`;

  return (
    <div className="try cleanup">
      <div className="crm">
        <div className="crm-top">
          <p><b>{title}</b>{review ? pair.why : phase === "crashed" ? "n8n stopped halfway. Restart it and see what it does." : !all ? "You kept all three pairs apart, so every record stays as it is." : "n8n reads each record again before it changes it."}</p>
          <ol aria-label="Matches">{pairs.map((p, i) => <li key={p.who} className={!review || i < at ? (same.includes(p) ? "yes" : "no") : i === at ? "now" : undefined}>{p.who}</li>)}</ol>
        </div>
        <div className={live ? "flow live" : "flow"} ref={box}>
          <svg aria-hidden="true">{wires.map((d, i) => <path key={i} d={d} />)}</svg>
          <div className="in">
            {review ? <><Card key={pair.a.id} row={pair.a} title={`Record ${pair.a.id}`} shared={pair.shared} /><Card key={pair.b.id} row={pair.b} title={`Record ${pair.b.id}`} shared={pair.shared} /></>
              : <div className="node"><h3>Approved</h3><ul>{same.map((p, i) => <li key={p.who} className={i < written ? "yes" : undefined}>{p.who}</li>)}{!all && <li>Nobody</li>}</ul></div>}
          </div>
          <div className="mid">
            {review ? <Card key={pair.who} row={pair.one} title="One record" one />
              : <div className="node one"><h3><span className="mark"><img src="/icons/n8n.svg" width="20" height="20" alt="" />n8n</span><span>{live ? "Working" : phase === "crashed" ? "Stopped" : phase === "written" ? "Finished" : "Waiting"}</span></h3><div className="bar-line"><i style={{ transform: `scaleX(${all ? written / all : 0})` }} /></div><dl><div><dt>Written</dt><dd>{written}</dd></div><div><dt>Still to do</dt><dd>{all - written}</dd></div></dl></div>}
          </div>
          <div className="out">
            {["Airtable", "HubSpot"].map((name) => <div key={name} className="node"><h3><span className="mark"><img src={`/icons/${name.toLowerCase()}.svg`} width="20" height="20" alt="" />{name}</span></h3><dl><div><dt>{review ? (name === "Airtable" ? "Names and phone" : "Contact") : "Students"}</dt><dd>{review ? (name === "Airtable" ? "filled in" : "new") : `${written} of ${all}`}</dd></div></dl></div>)}
          </div>
        </div>
        <div className="console">
          <div className="chips" {...kept}>
            {review && <><Chip go onClick={() => decide(true)}>Same student</Chip><Chip onClick={() => decide(false)}>Different students</Chip></>}
            {phase === "ready" && all > 0 && <><Chip go onClick={() => write()}>{`Write ${all} ${all === 1 ? "match" : "matches"}`}</Chip><label className="tick"><input type="checkbox" checked={crash} onChange={(e) => setCrash(e.target.checked)} /> Crash n8n halfway</label></>}
            {phase === "crashed" && <Chip go onClick={() => write(true)}>Restart n8n</Chip>}
            {phase === "written" && <Chip go onClick={undo}>Undo the run</Chip>}
            {!review && !live && phase !== "crashed" && <Chip onClick={again}>Start over</Chip>}
            {live && <p className="busy">{phase === "undoing" ? "Undoing" : "Writing"}…</p>}
          </div>
          <ol className="run" aria-live="polite" aria-label="Log">{log.length ? log.map((l) => <li key={l.id} className={l.kind}>{l.text}</li>) : <li className="empty">n8n's log shows here.</li>}</ol>
        </div>
      </div>
      <Steps steps={steps} at={step} />
    </div>
  );
}
