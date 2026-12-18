import { ProjectPage } from "../components/project-page";
import { pageMeta, projects } from "../content";
import drawing from "../hairline/gallery";
import { fontLink } from "../themes";

const project = projects.find((p) => p.id === "oriel")!;
export const links = () => fontLink("bodoni-moda-500");
export const meta = () => pageMeta(`/${project.slug}`, "oriel", project.line, project.name);

export default function Oriel() {
  return <ProjectPage id="oriel" figure={drawing} />;
}
