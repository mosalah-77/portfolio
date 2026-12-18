import type { Config } from "@react-router/dev/config";
import { projects } from "./app/projects/index.ts";

// Every page is written out as plain HTML at build time, so the site reads without JavaScript
// and deploys as static files.
export default {
  ssr: false,
  prerender: ["/", ...projects.map((p) => `/${p.slug}`), "/how-i-work", "/stack", "/404"],
} satisfies Config;
