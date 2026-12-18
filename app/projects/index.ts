import { agent } from "./agent.ts";
import { crm } from "./crm.ts";
import { fixcity } from "./fixcity.ts";
import { honeypot } from "./honeypot.ts";
import { oriel } from "./oriel.ts";
import { samepage } from "./samepage.ts";
import type { Project } from "./types.ts";

/** In the order they are shown. To add a project, write its file and put it in this list; see README.md. */
export const projects: Project[] = [agent, crm, samepage, oriel, fixcity, honeypot];
