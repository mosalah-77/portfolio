import type { Project } from "./types.ts";

export const fixcity: Project = {
  slug: "fixcity",
  name: "FixCity",
  kind: "Mobile web app",
  line: "Report a problem with a road or a streetlight and follow it through to the repair. In Arabic and English, with made-up data.",
  facts: [["Type", "Mobile web app"], ["Built with", "Flutter, Dart and Supabase"]],
  links: [{ label: "Try the live demo", href: "https://go.mosalah-77.workers.dev/fixcity" }, { label: "Read the code", href: "https://go.mosalah-77.workers.dev/fixcity-code" }],
  look: { ground: "#c9a147", ink: "#16293d", face: '"Work Sans", sans-serif', weight: 600, tracking: "-0.04em" },
  paper: { ground: "#16293d", ink: "#ffffff", accent: "#d6b25e", text: '"Work Sans", sans-serif' },
  workings: ["wall-fixcity-states", "wall-fixcity-rule", "wall-fixcity-words"],
  picture: { name: "fixcity-screens", width: 2400, height: 1573, alt: "Three FixCity screens: choosing a role, the resident's home screen, and the same screen in Arabic." },
  more: [{ name: "fixcity-reports", width: 2400, height: 1573, alt: "Three more: the start of the demo, the resident's reports, and one report with its details." }],
  card: "fixcity",
  steps: [
    "A resident describes a problem in the app and picks where it is.",
    "Staff review the report and hand it to the district, and handing off and repairing are separate permissions.",
    "The district repairs it, and the app shows the resident each stage.",
  ],
  sections: [
    { title: "From a report to a repair", text: ["A resident describes a problem, picks a location and follows the report through staff review and the district's repair."], facts: [
      ["Pending", "A resident reports the problem and staff check it."],
      ["Sent to district", "Staff hand it to the district team."],
      ["In progress", "The crew starts and adds notes as it goes."],
      ["Resolved", "A note and a photo close the report."],
    ] },
    { title: "What I spotted", facts: [
      ["Duties that overlapped", "Staff and district jobs ran into each other. Handing a report off and repairing it are now separate permissions."],
      ["A photo problem on a crew's first update", "Photos can now go with the first update, and stay beside the entry they belong to."],
    ] },
    { title: "A team project", text: ["FixCity started as a six-person graduation project at my university. I worked on the user flow, shared the technical direction and built parts of the frontend, then extended it into a browser demo. The team and the original repository are credited in the README."], note: "A student prototype with made-up data. It is not an official government service." },
  ],
};
