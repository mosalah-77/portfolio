import { ProjectPage } from "../components/project-page";
import { pageMeta, projects } from "../content";
import drawing from "../hairline/report";
import { fontLink } from "../themes";

const project = projects.find((p) => p.id === "fixcity")!;
export const links = () => fontLink("work-sans");
export const meta = () => pageMeta(`/${project.slug}`, "fixcity", project.line, project.name);

export default function FixCity() {
  return <ProjectPage id="fixcity" figure={drawing} />;
}
