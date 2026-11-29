import { useScroll } from "motion/react";
import { useRef } from "react";
import { Stages } from "../components/chapters";
import { Facts, ProjectPage, Story } from "../components/project-page";
import { HowItWorks } from "../components/how-it-works";
import report from "../hairline/report";
import { pictures, projects, fontLinks, pageMeta } from "../content";
import { useMotionOn } from "../motion";

const { fixcity, honeypot } = projects;
export const links = fontLinks("work-sans");
export const meta = () => pageMeta(`/${fixcity.slug}`, "fixcity", fixcity.line, fixcity.name);

export default function FixCity() {
  return (
    <ProjectPage
      project={fixcity}
      next={honeypot}
      still
      image={{ ...pictures.phone, alt: "FixCity's home screen, with a button to report a problem and a grid of problem types." }}
    >
      <HowItWorks
        figure={report}
        label="A phone and two trays, for the resident, the staff and the district, with a report card moving between them. Behind them a pothole is pinned, coned off and patched."
        steps={[
          { text: "A resident describes a problem in the app and picks where it is.", at: [113, 152], reads: /^resident$/ },
          { text: "Staff review the report and hand it to the district, and handing off and repairing are separate permissions.", at: [174, 183], reads: /^staff$/ },
          { text: "The district repairs it, and the app shows the resident each stage.", at: [236, 213], reads: /^district$/ },
        ]}
      />
      <Story title="From a report to a repair">
        <p>A resident describes a problem, picks a location and follows the report through staff review and the district's repair.</p>
        <Journey />
      </Story>
      <Facts
        title="What I spotted"
        items={[
          { name: "Duties that overlapped", text: "Staff and district jobs ran into each other. Handing a report off and repairing it are now separate permissions." },
          { name: "A photo problem on a crew's first update", text: "Photos can now go with the first update, and stay beside the entry they belong to." },
        ]}
      />
      <Story title="A team project">
        <p>FixCity started as a six-person graduation project at my university. I worked on the user flow, shared the technical direction and built parts of the frontend, then extended it into a browser demo. The team and the original repository are credited in the README.</p>
        <p className="fine">A student prototype with made-up data. It is not an official government service.</p>
      </Story>
    </ProjectPage>
  );
}

function Journey() {
  const on = useMotionOn();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "start 0.25"] });
  return <div ref={ref}><Stages t={on ? scrollYProgress : undefined} /></div>;
}
