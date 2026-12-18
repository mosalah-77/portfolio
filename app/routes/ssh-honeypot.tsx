import { ProjectPage } from "../components/project-page";
import { pageMeta, projects } from "../content";
import drawing from "../hairline/decoy";
import { fontLink } from "../themes";

const project = projects.find((p) => p.id === "honeypot")!;
export const links = () => fontLink("jetbrains-mono");
export const meta = () => pageMeta(`/${project.slug}`, "honeypot", project.line, project.name);

export default function Honeypot() {
  return <ProjectPage id="honeypot" figure={drawing} />;
}
