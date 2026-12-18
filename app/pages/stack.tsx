import { Opens } from "../passage";
import { projects } from "../projects";
import { ongoing, pageMeta, stack } from "../site";
import { Plain } from "./parts";

export const meta = () => pageMeta("/stack", "portfolio", "The languages, frameworks and tools I work with, what I'm learning now, and what I'm building.", "Stack");

export default function Stack() {
  return (
    <Plain title="Stack">
      {stack.map((g) => (
        <section className="part" key={g.label}>
          <h2>{g.label}</h2>
          <ul className="tools">{g.items.map((t) => <li key={t.name}><img src={`/icons/${t.icon}.svg`} alt="" width="22" height="22" loading="lazy" />{t.name}</li>)}</ul>
        </section>
      ))}
      <section className="part">
        <h2>Ongoing projects</h2>
        <ul className="ongoing">
          {ongoing.map(({ name, note, slug }) => {
            const project = projects.find((p) => p.slug === slug);
            return <li key={name}>{project ? <Opens project={project}>{name}</Opens> : <b>{name}</b>}{note && `, ${note}`}</li>;
          })}
          <li>More on the way. I keep building.</li>
        </ul>
      </section>
    </Plain>
  );
}
