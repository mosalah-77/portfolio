import { ProjectPage } from "../components/project-page";
import { pageMeta, projects } from "../content";
import drawing from "../hairline/halves";

const project = projects.find((p) => p.id === "samepage")!;
export const meta = () => pageMeta(`/${project.slug}`, "samepage", project.line, project.name);

export default function Samepage() {
  return <ProjectPage id="samepage" figure={drawing} />;
}
