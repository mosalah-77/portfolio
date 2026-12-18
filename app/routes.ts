import { type RouteConfig, index, route } from "@react-router/dev/routes";
import { projects } from "./projects/index.ts";

export default [
  index("pages/home.tsx"),
  ...projects.map((p) => route(p.slug, "pages/project.tsx", { id: p.slug })),
  route("how-i-work", "pages/how-i-work.tsx"),
  route("stack", "pages/stack.tsx"),
  route("*", "pages/not-found.tsx"),
] satisfies RouteConfig;
