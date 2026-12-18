import { Opens } from "../passage";
import { projects } from "../projects";
import { answers, pageMeta } from "../site";
import { Plain } from "./parts";

export const meta = () => pageMeta("/how-i-work", "portfolio", "Questions I get asked about how I build software, and my answers.", "How I work");

export default function HowIWork() {
  return (
    <Plain title="How I work">
      {answers.map((x) => (
        <section className="part qa" key={x.q}>
          <h2>{x.q}</h2>
          <div>
            {x.steps && <ol className="flow">{x.steps.map((t) => <li key={t}>{t}</li>)}</ol>}
            {x.a?.map((t) => <p key={t}>{t}</p>)}
            {x.proof && (
              <ul className="proof">
                {x.proof.map(({ slug, figure, text }) => {
                  const p = projects.find((y) => y.slug === slug)!;
                  return (
                    // each one in its own project's colours, and it opens that project
                    <li key={slug} style={{ "--c": p.look.ground, "--c-ink": p.look.ink, "--c-face": p.look.face } as React.CSSProperties}>
                      <b>{figure}</b>
                      <span>{text}</span>
                      <Opens project={p} className="chip">{p.name}</Opens>
                    </li>
                  );
                })}
              </ul>
            )}
            {x.facts && <dl>{x.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            {x.after?.map((t) => <p key={t}>{t}</p>)}
          </div>
        </section>
      ))}
    </Plain>
  );
}
