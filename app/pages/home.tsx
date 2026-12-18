import { useContext, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useNavigationType } from "react-router";
import { fly } from "../flight";
import { Opens, Passage, Tile, useEnter } from "../passage";
import { projects } from "../projects";
import type { Project } from "../projects/types";
import { pageMeta, person } from "../site";
import { Building } from "./building";
import { Contact, EmailMe, lookStyle, ROOM, Scene, side } from "./parts";

export const meta = () => pageMeta("/", "portfolio", person.intro);

const [first, last] = person.name.split(" ");
const winner = projects.find((p) => p.award);
let opened = false; // the opening plays once a visit

type Flight = ReturnType<typeof fly>;
const Stop = ({ project: p, eager, flight }: { project: Project; eager: boolean; flight: React.RefObject<Flight | undefined> }) => (
  <section id={p.slug} className={`stop ${side(p)}`} style={lookStyle(p)}><Scene project={p} eager={eager} enter={useEnter(p, () => flight.current?.now())} /></section>
);

export default function Home() {
  const root = useRef<HTMLDivElement>(null);
  const flight = useRef<Flight>(undefined);
  const { hash, key } = useLocation(), arrived = useRef(key), passage = useContext(Passage), how = useNavigationType();

  useLayoutEffect(() => {
    if (!document.documentElement.classList.contains("fly")) return;
    const f = fly(root.current!, projects, ROOM);
    flight.current = f;
    root.current!.classList.add("on"); // the list can be seen from here on; see the flag in root.tsx
    if (!opened && !location.hash && scrollY < 10) f.open();
    opened = true;
    passage.close(root.current!); // back from a project, its page goes into its card again
    return f.stop;
  }, []);
  useLayoutEffect(() => {
    const i = projects.findIndex((p) => `#${p.slug}` === hash);
    if (i >= 0) flight.current?.goTo(i, "instant");
    if (hash === "#projects") { if (key === arrived.current) flight.current?.goTo(projects.length, "instant"); else flight.current?.toList(); }
    if (!hash && key !== arrived.current && how !== "POP") { if (flight.current) flight.current.toTop(); else scrollTo({ top: 0, behavior: "smooth" }); } // my name in the header
  }, [hash, key]);

  return (
    <main id="main" tabIndex={-1} className="home">
      <div className="flight" ref={root}>
        <div className="space">
          <canvas className="lens" aria-hidden="true" />
          <div className="screen">
            <header className="hello">
              <h1><span><span>{first}</span></span> <span><span>{last}</span></span></h1>
              <div className="under">
                <p>{person.intro} <EmailMe /> <small>The wall is code, tests and logs from these projects. <span>The glass shows them finished.</span></small></p>
                <div className="go">
                  <Link className="button" to="/#projects">See all projects</Link>
                  {winner && <Opens project={winner} className="won"><b>{winner.award!.short[0]}</b> {winner.award!.short[1]}</Opens>}
                </div>
              </div>
            </header>
          </div>
          {projects.map((p, i) => <Stop key={p.slug} project={p} eager={i < 3} flight={flight} />)}
          <a className="drop" href="#projects" hidden>{null}</a>
        </div>

        <section className="all" id="projects">
          <h2>Projects</h2>
          <ul className="cards">{projects.map((p) => <li key={p.slug}><Tile project={p} note={p.award ? <span className="prize">{p.award.title}</span> : <span>{p.kind}</span>} sizes="(max-width: 800px) 45vw, 30vw" /></li>)}</ul>
          <Building />
          <Contact />
        </section>
      </div>
    </main>
  );
}
