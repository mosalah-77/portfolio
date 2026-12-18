import { ProjectPage } from "../components/project-page";
import { pageMeta, projects } from "../content";
import drawing from "../hairline/fitter";
import { fontLink } from "../themes";

const project = projects.find((p) => p.id === "fitter")!;
export const links = () => fontLink("jost");
export const meta = () => pageMeta(`/${project.slug}`, "agent", project.line, project.name);

export default function Fitter() {
  return <ProjectPage id="fitter" figure={drawing} />;
}
