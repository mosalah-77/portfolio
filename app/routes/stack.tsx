import { Link } from "react-router";
import { ongoing, pageMeta, stack } from "../content";
import { Letters } from "../motion";

export const meta = () => pageMeta("/stack", "portfolio", "The languages, frameworks and tools I work with, what I'm learning now, and what I'm building.", "Stack");

export default function Stack() {
  return (
    <section className="how is-page">
      <h1 aria-label="Stack"><Letters text="Stack" /></h1>
      <dl className="stack-list">
        {stack.map((g) => (
          <div key={g.label}>
            <dt>{g.label}</dt>
            <dd>
              <ul>
                {g.items.map((t) => (
                  <li key={t.name} className="tool">
                    <img src={`/icons/${t.icon}.svg`} alt="" width="24" height="24" loading="lazy" />
                    {t.name}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        ))}
        <div>
          <dt>Ongoing projects</dt>
          <dd>
            <ul className="ongoing">
              {ongoing.map((p) => (
                <li key={p.name}><strong>{p.to ? <Link to={p.to}>{p.name}</Link> : p.name}</strong>{p.note && <span>, {p.note}</span>}</li>
              ))}
              <li className="more">More on the way. I keep building.</li>
            </ul>
          </dd>
        </div>
      </dl>
    </section>
  );
}
