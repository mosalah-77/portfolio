import type { ProjectId } from "./themes";

// Every fact, link and line of copy that could change lives here.
/** For links that leave the site: a new tab that gets no handle on this one and no referrer. */
export const newTab = { target: "_blank", rel: "noopener noreferrer" };
const go = (key: string) => `https://go.mosalah-77.workers.dev/${key}`;

export const person = {
  name: "Mohamed Elmorshedy",
  email: "m.elmorshedy635@gmail.com",
  linkedin: "https://www.linkedin.com/in/mohamed-elmorshedy",
  github: "https://github.com/mosalah-77",
  intro:
    "Web developer and AI product builder in Cairo, open to fully remote roles.",
};

export type Project = {
  id: ProjectId;
  slug: string;
  name: string;
  /** The name broken over the lines of its scene's title. */
  lines: string[];
  kind: string;
  /** For the list on a narrow phone. */
  kindShort?: string;
  line: string;
  facts: [string, string][];
  /** One sentence for the tour. */
  tour: string;
  /** Left out when there is nothing to open in a browser. */
  demo?: string;
  /** Left out when the code isn't public. */
  code?: string;
};

export const projects: Project[] = [
  {
    id: "fitter",
    slug: "mattress-fitting-agent",
    name: "Mattress Fitting AI Agent",
    lines: ["Mattress", "Fitting", "AI Agent"],
    kind: "AI agent, award winner",
    kindShort: "Award winner",
    line: "Asks six questions by text or voice, matches a mattress and books a demo fitting.",
    facts: [["Reply time", "1 to 3 seconds, down from 20 to 30"], ["Demo", "Concept build, not affiliated with the store"]],
    tour: "It won Best in Mattress & Sleep at Agent Games. Replies come back in 1 to 3 seconds.",
    // Not a short link yet. The agent runs on Agentplace and its code isn't public.
    demo: "https://bz8t5r8ywuzj.run.agentplace.io/",
  },
  {
    id: "samepage",
    slug: "samepage",
    name: "Samepage",
    lines: ["Samepage"],
    kind: "Web app",
    line: "A studio collects a website brief from a client as a chat, then approves it or sends it back.",
    facts: [["Type", "Web app"], ["Built with", "React and TypeScript on Cloudflare"]],
    tour: "One client can't see another's work, and two saves at once can't overwrite each other.",
    demo: go("samepage"),
    code: go("samepage-code"),
  },
  {
    id: "oriel",
    slug: "oriel-and-reed",
    name: "Oriel & Reed",
    lines: ["Oriel", "& Reed"],
    kind: "Website",
    line: "A site for a made-up interior design studio, with a gallery you can filter by room.",
    facts: [["Type", "Website"], ["Built with", "React, TypeScript and plain CSS"]],
    tour: "A gallery you filter by room, with an image viewer that works from the keyboard.",
    demo: go("oriel"),
    code: go("oriel-code"),
  },
  {
    id: "fixcity",
    slug: "fixcity",
    name: "FixCity",
    lines: ["FixCity"],
    kind: "Mobile web app",
    line: "Report a problem with a road or a streetlight and follow it through to the repair. In Arabic and English, with made-up data.",
    facts: [["Type", "Mobile web app"], ["Built with", "Flutter, Dart and Supabase"]],
    tour: "A report passes from resident to staff to district, and each role can only do its own step.",
    demo: go("fixcity"),
    code: go("fixcity-code"),
  },
  {
    id: "honeypot",
    slug: "ssh-honeypot",
    name: "SSH Honeypot",
    lines: ["SSH", "Honeypot"],
    kind: "Security tool",
    line: "A fake SSH server that records every password a bot tries and every command it types, and runs none of them.",
    facts: [["Type", "Security tool"], ["Built with", "Python and Paramiko"]],
    tour: "A fake SSH server. It records what a bot types and runs none of it.",
    // It only runs on my own machine, so there is no demo to open.
    code: go("honeypot-code"),
  },
];

/** The agent's award, and what its page says beside the live screen. */
export const award = {
  short: "Best in Mattress & Sleep",
  full: "Best in Mattress & Sleep, Agent Games",
  event: "Agent Games: Main Street Edition, a 72-\u2060hour hackathon, December 2026",
  line: "An agent that asks six questions by text or voice, matches you to one of a mattress store's own mattresses and books a demo fitting.",
  stack: "Agentplace, with custom code",
  note: "Concept build, not affiliated with the store.",
  certificate: "/img/fitter-certificate-1400.webp",
  certificateAlt: "The winner's certificate from Agentplace: Best in Mattress & Sleep, awarded to Mohamed Elmorshedy, certificate ID AG-MS-037.",
  certificateCaption: "Agent Games: Main Street Edition. Issued 10 December 2026.",
};

/**
 * One section of a project page: running text, a list of claims with their detail, or text above something that moves
 * as it scrolls by (`rooms`, `stages`, `session`) or plays (`walkthrough`).
 */
export type Section = { title: string; text?: string[]; facts?: [string, string][]; note?: string; show?: "rooms" | "stages" | "session" | "walkthrough" };
/** `at` is the place in the 400 by 320 drawing that shows the step. */
export type Step = { text: string; at: [number, number] };
export type ProjectPage = { drawing: string; hint: string; steps: Step[]; sections: Section[] };

export const pages: Record<ProjectId, ProjectPage> = {
  fitter: {
    drawing: "Six answer cards in a stack, a mattress that pulls apart into its layers, and a calendar page where one slot is booked and a confirmation envelope slides out.",
    hint: "Scroll, or pick a step here or on the drawing.",
    steps: [
      { text: "The shopper answers six questions, by tapping or by voice.", at: [57, 124] },
      { text: "The agent matches one of the store's own mattresses and shows it layer by layer.", at: [192, 167] },
      { text: "The shopper books a fitting, and a confirmation email goes out.", at: [326, 209] },
    ],
    sections: [
      { title: "The result", text: ["Agentplace named it the best agent in the Mattress & Sleep track at Agent Games: Main Street Edition, a 72-hour hackathon that ran from 4 to 7 December 2026. 427 people registered and 118 shipped an agent."], note: "A recommendation letter from Agentplace's CEO is available on request." },
      { title: "Worth a look", facts: [
        ["Replies in 1 to 3 seconds, down from 20 to 30", "The template agent took 20 to 30 seconds to load. I drew the fixed screens from code instead, so questions and matches now come back in 1 to 3 seconds."],
        ["Pressing Book twice still books once", "A double press makes one booking, one email and one row in the sheet."],
        ["Tested the way a customer would use it", "Seven customer scripts, and every line had to pass. The dry run caught 8 failures before launch. The live run caught 4 more, which I fixed and republished in about 20 minutes."],
        ["Every answer points to a source", "Each answer is tied to a page on the store's own site, and the build stops if a banned phrase gets into any uploaded file."],
        ["It never speaks for the store", "The organisers ruled on a demo badge, a not-affiliated line and never speaking as the store. Each ruling became a tested rule within hours."],
      ] },
      { title: "Where it stops", text: ["On a real phone the chat bar covered part of the page, and some buttons are smaller than a thumb wants: 20 to 28 pixels against the usual 44. Voice works, but it's a small button that deserves more room.", "Bookings go to my own demo calendar, inbox and sheet, not the store's."] },
      { title: "My decisions", text: ["I picked the business after screening about 88 candidates. My first plan sent visitors to the store's real booking page, cart and phone. I stopped it because the store never agreed to that, and the organisers made the same ruling four days later.", "Every screen was approved as a free mockup before any paid build, and I kept credits back for fixes after launch. The artwork was created from scratch, based on the real store's branding."], note: "Concept build, not affiliated with the store. The names and bookings in the demo are made up." },
    ],
  },
  samepage: {
    drawing: "One page cut in two: the studio's questions on one half, the client's answers on the other, the server's seam between them, and the approval seal over the page.",
    hint: "Answer as the client, then approve as the studio. The drawing follows along.",
    steps: [
      { text: "The client answers the studio's six questions one at a time in the browser.", at: [139, 160] },
      { text: "The server stores each answer as a new version, and a repeated save can't land twice.", at: [194, 178] },
      { text: "The studio approves one version, and that version becomes the handoff.", at: [262, 92] },
    ],
    sections: [
      { title: "From a form to a conversation", text: ["The first version showed the brief, requests, history and activity on one screen, and you had to work out the order yourself. I threw it out.", "Now the studio asks six questions and the client answers one at a time. The studio approves one version or sends it back with a note, and an approved brief becomes a handoff with a first-jobs list."] },
      { title: "A short walkthrough", text: ["A client answers the studio's questions and sends the brief. The studio asks for a change, then approves the next version. No sound."], show: "walkthrough" },
      { title: "What I noticed in review", text: ["While reviewing a later design I noticed the client's screen listed other clients' projects, so that came out before release. The server refuses that access."] },
      { title: "Worth a look", facts: [
        ["One client can't see another's work", "Every read and write is checked on the server. Someone else's project gets the same 404 as one that doesn't exist."],
        ["Two saves at once can't overwrite each other", "Each change carries the version it last saw. One save wins and the other is asked to send again."],
        ["A retry can't save twice", "If the reply is lost and the browser tries again, the server returns the first result."],
        ["Approval points at one version", "Answers are never edited in place, so the handoff reads exactly what was approved."],
      ] },
      { title: "My decisions", text: ["I set the scope, picked the stack, took the design through several rounds and decided what shipped."], note: "The people and companies in the demo are made up." },
    ],
  },
  oriel: {
    drawing: "A gallery wall on a floor, three rails along its top, one for each room, and nine framed pictures hung from them by wires.",
    hint: "Filter the gallery, then open a photo. The drawing follows along.",
    steps: [
      { text: "The page shows every photo and keeps one piece of state: the room you picked.", at: [192, 240] },
      { text: "Picking a room updates that state, and React redraws the gallery with that room only.", at: [211, 74] },
      { text: "Opening a photo puts it in a native dialog that keeps keyboard focus inside.", at: [211, 158] },
    ],
    sections: [
      { title: "A studio site, room by room", text: ["Oriel & Reed is a made-up interior design studio. The site has room concepts, a gallery you can filter by room, an image viewer that works from the keyboard and a consultation form that is clearly a demo: nothing is sent or saved."], show: "rooms" },
      { title: "Worth a look", facts: [
        ["The image viewer", "It opens as a native dialog, keeps keyboard focus inside and returns it to the picture you opened."],
        ["The form", "It checks each field, shows when it is sending, and has a state for failure as well as success."],
        ["Motion", "The hero moves with the scroll in plain CSS. Phones and reduced-motion visitors get it still."],
      ] },
      { title: "My decisions", text: ["I chose the project, set the goals and the visual design, then made CSS and TypeScript changes by hand and checked each one in the browser."], note: "Photographs by Spacejoy and Ali Moradi on Unsplash, used as reference images." },
    ],
  },
  fixcity: {
    drawing: "A phone and two trays, for the resident, the staff and the district, with a report card moving between them. Behind them a pothole is pinned, coned off and patched.",
    hint: "Move one report through all three roles. The drawing follows along.",
    steps: [
      { text: "A resident describes a problem in the app and picks where it is.", at: [113, 152] },
      { text: "Staff review the report and hand it to the district, and handing off and repairing are separate permissions.", at: [174, 183] },
      { text: "The district repairs it, and the app shows the resident each stage.", at: [236, 213] },
    ],
    sections: [
      { title: "From a report to a repair", text: ["A resident describes a problem, picks a location and follows the report through staff review and the district's repair."], show: "stages" },
      { title: "What I spotted", facts: [
        ["Duties that overlapped", "Staff and district jobs ran into each other. Handing a report off and repairing it are now separate permissions."],
        ["A photo problem on a crew's first update", "Photos can now go with the first update, and stay beside the entry they belong to."],
      ] },
      { title: "A team project", text: ["FixCity started as a six-person graduation project at my university. I worked on the user flow, shared the technical direction and built parts of the frontend, then extended it into a browser demo. The team and the original repository are credited in the README."], note: "A student prototype with made-up data. It is not an official government service." },
    ],
  },
  honeypot: {
    drawing: "A server cabinet on a turntable. Turned round, it is a thin painted board with a recorder and a paper roll behind it.",
    hint: "Guess a password, then type a command. The drawing follows along.",
    steps: [
      { text: "A bot connects over a real SSH handshake and guesses passwords until a weak one is let in.", at: [80, 150] },
      { text: "Behind the prompt there is no shell: each command is matched against a short list and text is printed back.", at: [200, 150] },
      { text: "Every login attempt and command goes to the log and shows on the dashboard.", at: [320, 150] },
    ],
    sections: [
      { title: "One visit, start to finish", text: ["A wrong password is refused, as a real server would refuse it. A weak one is let in on purpose. From then on the visitor is typing into a decoy that looks each command up in a short list and prints text back."], note: "Redrawn for this page from a test on my own machine.", show: "session" },
      { title: "Worth a look", facts: [
        ["It passes for a real server", "The scanner nmap reports it as OpenSSH 9.6 on Ubuntu, and the fake shell's answers match that release."],
        ["It fools a brute-force tool", "Hydra reports the weak passwords as valid logins, so the attacker's own tooling thinks it got in."],
        ["Nothing typed is ever run", "The shell has no way to run a command. It only matches what was typed against its list."],
        ["The dashboard can't be turned on its owner", "Whatever an attacker types is shown as text, never as HTML. A password written as a script tag is only characters on the screen."],
        ["Only my own machine can reach it", "It listens on 127.0.0.1, so nothing on the network or the internet gets to it."],
      ] },
      { title: "Where it stops", text: ["This is a small learning project. A person poking at the shell would see through it quickly: there are no files to read and only a handful of commands answer.", "It has only run on my own machine, so nothing here was caught from a real attacker. The README lists the other limits and what it would take to put it on the internet safely."] },
      { title: "My decisions", text: ["I wanted a small security project I could run and explain. I chose a real SSH handshake over a plain socket, because nothing less gets far enough to see a password, and I set the rule that it stays on my own machine.", "I decided how far the decoy goes and set the dashboard's look. I tested each version by hand in a terminal: guessing passwords, getting cut off, logging in with a weak one and typing into the fake shell while the log filled up."] },
    ],
  },
};

export const fixcityStages = [
  { name: "Pending", text: "A resident reports the problem and staff check it." },
  { name: "Sent to district", text: "Staff hand it to the district team." },
  { name: "In progress", text: "The crew starts and adds notes as it goes." },
  { name: "Resolved", text: "A note and a photo close the report." },
];

/** One visit to the honeypot: what the visitor sees, and what the log keeps. Passwords never show on the visitor's side. */
export const honeypotSession = {
  seen: [
    "$ ssh -p 2222 root@127.0.0.1",
    "root@127.0.0.1's password:",
    "Permission denied, please try again.",
    "root@127.0.0.1's password:",
    "root@ubuntu:~# whoami",
    "root",
    "root@ubuntu:~# cat /etc/shadow",
    "cat: /etc/shadow: No such file or directory",
  ],
  // `at` is the visitor's line that causes the entry.
  logged: [
    { at: 2, kind: "login", text: "root / nope", note: "refused" },
    { at: 4, kind: "login", text: "root / 123456", note: "let in" },
    { at: 5, kind: "command", text: "whoami" },
    { at: 7, kind: "command", text: "cat /etc/shadow" },
  ],
};

/** The closing section of the front page. */
export const closing = {
  open: "Open to fully remote roles in development, technical support and software implementation.",
  columns: [
    { title: "How I build", text: ["I start with who it's for and what they need to get done.", "Then I write down what it has to do and what it has to refuse, build it, and test it as each kind of user.", "If it isn't good enough it goes back, with the reason."] },
    { title: "Where AI comes in", text: ["I work with AI coding tools. They're fast, and they get things wrong.", "What to build, how it should work and whether it's ready are my decisions. I test everything myself.", "Each project's README explains how it was made."] },
    { title: "Working with me", text: ["I'm in Cairo, and I work in English and Arabic.", "Email is the quickest way to reach me.", "A recommendation letter from Agentplace's CEO is available on request."] },
  ],
};

/** Two sizes of a picture; the browser takes the one that fits. `sizes` is how wide it is shown. */
const picture = (name: string, small: number, width: number, height: number, sizes: string) => ({
  src: `/img/${name}-${width}.webp`,
  srcSet: `/img/${name}-${small}.webp ${small}w, /img/${name}-${width}.webp ${width}w`,
  sizes,
  width,
  height,
});
const wide = "(max-width: 800px) 92vw, 56vw";
const phone = (name: string) => ({ src: `/img/${name}.webp`, width: 390, height: 845 });
export const pictures = {
  samepage: picture("samepage-light", 800, 1600, 1000, wide),
  living: picture("oriel-living-room", 640, 1280, 938, wide),
  olive: picture("oriel-olive-room", 640, 1280, 854, "(max-width: 800px) 92vw, 24vw"),
  kitchen: picture("oriel-timber-kitchen", 640, 1280, 854, "(max-width: 800px) 92vw, 24vw"),
  bedroom: picture("oriel-linen-bedroom", 640, 1280, 854, "(max-width: 800px) 92vw, 24vw"),
  dashboard: picture("honeypot-dashboard", 640, 1280, 900, wide),
  phone: picture("fixcity-phone", 390, 780, 1688, "(max-width: 800px) 46vw, 18vw"),
  roles: phone("fixcity-roles"),
  detail: phone("fixcity-detail"),
  arabic: phone("fixcity-arabic"),
};

export type QA = { q: string; a: string[] };
export const answers: QA[] = [
  {
    q: "How do you build something?",
    a: [
      "I start with who it's for and what they need to get done.",
      "Then I write down what it has to do and what it has to refuse, build it, and test it as each kind of user.",
      "If it isn't good enough it goes back, with the reason.",
    ],
  },
  {
    q: "Where does AI come in?",
    a: [
      "I work with various coding tools, including AI. The AI ones are fast, and they get things wrong.",
      "What to build, how it should work and whether it's ready are my decisions. I test everything myself.",
      "Each project's README explains how it was made.",
    ],
  },
  {
    q: "Has testing it yourself ever mattered?",
    a: [
      "Yes. Reviewing a design for one of my apps, I saw the client's screen listed every other client's project.",
      "It came out before release. A client now sees one project, and the server refuses the rest.",
      "That app also started as a form. People had to guess what to do next, so I turned it into a conversation.",
    ],
  },
  {
    q: "What did you do before this?",
    a: [
      "Customer service, B2B sales and account management. At BPOHive I managed a client account and led its team.",
      "It taught me to turn what a client says into something a team can build. I also co-run a small web studio, Halvern, with a technical co-founder.",
      "I have a BSc in Business Information Systems from Badr University in Cairo. It covered programming, web development, databases and cybersecurity, among other subjects.",
      "I'm working through The Odin Project to refresh the web side and keep good developer practices in mind.",
      "Arabic is my first language and my English is fluent.",
    ],
  },
];

/** The Stack page: what I work with, as icons from Simple Icons (public/icons), then what's in progress. */
type Tool = { name: string; icon: string };
export const stack: { label: string; items: Tool[] }[] = [
  { label: "Languages", items: [{ name: "TypeScript", icon: "typescript" }, { name: "JavaScript", icon: "javascript" }, { name: "HTML", icon: "html5" }, { name: "CSS", icon: "css" }, { name: "Python", icon: "python" }, { name: "SQL", icon: "sqlite" }, { name: "Dart", icon: "dart" }, { name: "C", icon: "c" }, { name: "C++", icon: "cplusplus" }] },
  { label: "Frameworks", items: [{ name: "React", icon: "react" }, { name: "Next.js", icon: "nextdotjs" }, { name: "React Router", icon: "reactrouter" }, { name: "Vite", icon: "vite" }, { name: "Node.js", icon: "nodedotjs" }, { name: "Flutter", icon: "flutter" }, { name: "Tauri", icon: "tauri" }, { name: "Drizzle", icon: "drizzle" }] },
  { label: "Platforms", items: [{ name: "Cloudflare Workers", icon: "cloudflareworkers" }, { name: "Supabase", icon: "supabase" }, { name: "Docker", icon: "docker" }, { name: "Android", icon: "android" }, { name: "WordPress", icon: "wordpress" }, { name: "Bricks Builder", icon: "bricks" }] },
  { label: "Building with", items: [{ name: "T3 Code", icon: "t3" }, { name: "Claude Code", icon: "claude" }, { name: "Codex", icon: "openai" }, { name: "Git", icon: "git" }, { name: "GitHub", icon: "github" }, { name: "GitHub Actions", icon: "githubactions" }, { name: "ESLint", icon: "eslint" }] },
  { label: "Work tools", items: [{ name: "Obsidian", icon: "obsidian" }, { name: "Figma", icon: "figma" }, { name: "Canva", icon: "canva" }, { name: "Airtable", icon: "airtable" }, { name: "HubSpot", icon: "hubspot" }, { name: "Salesforce", icon: "salesforce" }, { name: "Google Workspace", icon: "google" }, { name: "Trello", icon: "trello" }] },
  { label: "Courses", items: [{ name: "The Odin Project", icon: "theodinproject" }, { name: "ALX AI Career Essentials", icon: "alx" }] },
  { label: "Learning now", items: [{ name: "n8n", icon: "n8n" }, { name: "Hugging Face", icon: "huggingface" }, { name: "PyTorch", icon: "pytorch" }, { name: "Rust", icon: "rust" }] },
];

export const ongoing: { name: string; note?: string; to?: string }[] = [
  { name: "FixCity", note: "rebuilding the graduation project", to: "/fixcity" },
  { name: "Oriel & Reed", note: "a redesign and rebuild", to: "/oriel-and-reed" },
  { name: "Lodestar", note: "a space-themed life dashboard that keeps track of all your projects" },
  { name: "Head of design", note: "a Claude Code plugin that picks the right design skill for each job" },
  { name: "CRM cleanup tool", note: "an n8n workflow that tidies Airtable and HubSpot records" },
  { name: "My own small model", note: "fine-tuning an open-weights model to sort FixCity reports" },
  { name: "CloakOS", note: "an operating system for defensive hacking, built on Debian and co-developed with a friend" },
];

export const pageTitle = (t?: string) =>
  t ? `${t} | ${person.name}` : `${person.name} | Web developer and AI product builder`;

const site = "https://portfolio.mosalah-77.workers.dev";

/** A page's title and description, plus the tags that give its link a preview card when shared. */
export const pageMeta = (path: string, card: string, description: string, title?: string) => [
  { title: pageTitle(title) },
  { name: "description", content: description },
  { property: "og:title", content: pageTitle(title) },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: site + path },
  { property: "og:image", content: `${site}/og/${card}.png` },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "627" },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image", content: `${site}/og/${card}.png` },
];
