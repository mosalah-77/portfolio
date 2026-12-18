import type { Project } from "./types.ts";

export const samepage: Project = {
  slug: "samepage",
  name: "Samepage",
  kind: "Web app",
  line: "A studio collects a website brief from a client as a chat, then approves it or sends it back.",
  facts: [["Type", "Web app"], ["Built with", "React and TypeScript on Cloudflare"]],
  links: [{ label: "Try the live demo", href: "https://go.mosalah-77.workers.dev/samepage" }, { label: "Read the code", href: "https://go.mosalah-77.workers.dev/samepage-code" }],
  look: { ground: "#1a3c9e", ink: "#ffffff", face: "Figtree, sans-serif", weight: 600, tracking: "-0.045em" },
  paper: { ground: "#eef4fc", ink: "#0f1b40", accent: "#2553cc" },
  workings: ["wall-samepage-data", "wall-samepage-access", "wall-samepage-tests"],
  picture: { name: "samepage-chat", width: 2400, height: 1500, alt: "Samepage on the client's side: the studio's questions as a chat, with the progress of the brief beside it." },
  more: [
    { name: "samepage-review", width: 2400, height: 1500, alt: "The studio's side of the same brief, waiting to be approved." },
    { name: "samepage-home", width: 2400, height: 1500, alt: "Samepage's first page: \"Get your client on the same page.\"" },
  ],
  card: "samepage",
  steps: [
    "The client answers the studio's six questions one at a time in the browser.",
    "The server stores each answer as a new version, and a repeated save can't land twice.",
    "The studio approves one version, and that version becomes the handoff.",
  ],
  sections: [
    { title: "From a form to a conversation", text: ["The first version showed the brief, requests, history and activity on one screen, and you had to work out the order yourself. I threw it out.", "Now the studio asks six questions and the client answers one at a time. The studio approves one version or sends it back with a note, and an approved brief becomes a handoff with a first-jobs list."] },
    { title: "A short walkthrough", text: ["A client answers the studio's questions and sends the brief. The studio asks for a change, then approves the next version."], clip: { file: "samepage-walkthrough", poster: "samepage-walkthrough", width: 1920, height: 1080, label: "A walkthrough of Samepage, without sound" } },
    { title: "What I noticed in review", text: ["While reviewing a later design I noticed the client's screen listed other clients' projects, so that came out before release. The server refuses that access."] },
    { title: "Worth a look", facts: [
      ["One client can't see another's work", "Every read and write is checked on the server. Someone else's project gets the same 404 as one that doesn't exist."],
      ["Two saves at once can't overwrite each other", "Each change carries the version it last saw. One save wins and the other is asked to send again."],
      ["A retry can't save twice", "If the reply is lost and the browser tries again, the server returns the first result."],
      ["Approval points at one version", "Answers are never edited in place, so the handoff reads exactly what was approved."],
    ] },
    { title: "My decisions", text: ["I set the scope, picked the stack, took the design through several rounds and decided what shipped."], note: "The people and companies in the demo are made up." },
  ],
};
