// The site's own words and links. Each project's are in its file in app/projects.

/** For links that leave the site: a new tab that gets no handle on this one and no referrer. */
export const newTab = { target: "_blank", rel: "noopener noreferrer" };

export const person = {
  name: "Mohamed Elmorshedy",
  email: "m.elmorshedy635@gmail.com",
  linkedin: "https://www.linkedin.com/in/mohamed-elmorshedy",
  github: "https://github.com/mosalah-77",
  intro:
    "Web developer and AI product builder in Cairo. Available for fully remote roles, B2B contracts and freelance projects.",
};

export const open = "Available for fully remote roles in development, AI product building and software implementation, and for B2B contracts and freelance projects.";

/** How I work. Each answer takes the shape of what it says: steps, words, proof, or facts. */
export type QA = { q: string; a?: string[]; steps?: string[]; proof?: { slug: string; figure: string; text: string }[]; facts?: [string, string][]; after?: string[] };
export const answers: QA[] = [
  {
    q: "How do you build something?",
    steps: [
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
      "Most of the projects' READMEs say how they were made.",
    ],
  },
  {
    q: "Has testing it yourself ever mattered?",
    a: ["Yes, on every project. Before anything ships I use it the way each kind of user would, and I go looking for what breaks."],
    proof: [
      { slug: "samepage", figure: "1 leak", text: "caught before release. A client's screen listed every other client's project. Now a client sees one, and the server refuses the rest." },
      { slug: "mattress-fitting-agent", figure: "12 failures", text: "caught by seven customer scripts where every line had to pass: 8 before launch and 4 in the live run, fixed and republished in about 20 minutes." },
      { slug: "crm-cleanup", figure: "22 of 22", text: "pairs it called the same person were right, on 230 test records. Each way it can fail can be set off from its demo page." },
    ],
    after: ["Samepage also started as a form. People had to guess what to do next, so I turned it into a conversation."],
  },
  {
    q: "What did you do before this?",
    facts: [
      ["Work", "Customer service, B2B sales and account management. At BPOHive I managed a client account and led its team. It taught me to turn what a client says into something a team can build."],
      ["Studio", "I co-founded a small web studio, Halvern."],
      ["Degree", "A BSc in Business Information Systems from Badr University in Cairo. It covered programming, web development, databases and cybersecurity, among other subjects."],
      ["Learning", "I'm working through The Odin Project to refresh the web side and keep good developer practices in mind."],
      ["Languages", "Arabic is my first language and my English is fluent. I've just started learning German."],
    ],
  },
];

/** The Stack page: what I work with, as icons from Simple Icons (public/icons), then what's in progress. */
type Tool = { name: string; icon: string };
export const stack: { label: string; items: Tool[] }[] = [
  { label: "Languages", items: [{ name: "TypeScript", icon: "typescript" }, { name: "JavaScript", icon: "javascript" }, { name: "HTML", icon: "html5" }, { name: "CSS", icon: "css" }, { name: "Python", icon: "python" }, { name: "SQL", icon: "sqlite" }, { name: "Bash", icon: "bash" }, { name: "Dart", icon: "dart" }, { name: "C", icon: "c" }, { name: "C++", icon: "cplusplus" }] },
  { label: "Frameworks", items: [{ name: "React", icon: "react" }, { name: "Next.js", icon: "nextdotjs" }, { name: "React Router", icon: "reactrouter" }, { name: "Vite", icon: "vite" }, { name: "Node.js", icon: "nodedotjs" }, { name: "Flask", icon: "flask" }, { name: "Flutter", icon: "flutter" }, { name: "Tauri", icon: "tauri" }, { name: "Drizzle", icon: "drizzle" }, { name: "WebGL", icon: "webgl" }] },
  { label: "Platforms", items: [{ name: "Cloudflare Workers", icon: "cloudflareworkers" }, { name: "Cloudflare D1", icon: "cloudflare" }, { name: "Supabase", icon: "supabase" }, { name: "PostgreSQL", icon: "postgresql" }, { name: "Agentplace", icon: "agentplace" }, { name: "Docker", icon: "docker" }, { name: "Debian", icon: "debian" }, { name: "Android", icon: "android" }, { name: "WordPress", icon: "wordpress" }, { name: "Bricks Builder", icon: "bricks" }] },
  { label: "Building with", items: [{ name: "VS Code", icon: "vscode" }, { name: "T3 Code", icon: "t3" }, { name: "Claude Code", icon: "claude" }, { name: "Codex", icon: "openai" }, { name: "Git", icon: "git" }, { name: "GitHub", icon: "github" }, { name: "GitHub Actions", icon: "githubactions" }, { name: "ESLint", icon: "eslint" }] },
  { label: "Work tools", items: [{ name: "n8n", icon: "n8n" }, { name: "Obsidian", icon: "obsidian" }, { name: "Figma", icon: "figma" }, { name: "Canva", icon: "canva" }, { name: "Airtable", icon: "airtable" }, { name: "HubSpot", icon: "hubspot" }, { name: "Salesforce", icon: "salesforce" }, { name: "Google Workspace", icon: "google" }, { name: "Trello", icon: "trello" }] },
  { label: "Courses", items: [{ name: "The Odin Project", icon: "theodinproject" }, { name: "ALX AI Career Essentials", icon: "alx" }] },
  { label: "Learning now", items: [{ name: "Hugging Face", icon: "huggingface" }, { name: "PyTorch", icon: "pytorch" }, { name: "Rust", icon: "rust" }] },
];

export const ongoing: { name: string; note?: string; slug?: string }[] = [
  { name: "FixCity", note: "version 2, a rebuild of the graduation project", slug: "fixcity" },
  { name: "Oriel & Reed", note: "version 2, a redesign and rebuild", slug: "oriel-and-reed" },
  { name: "Lodestar", note: "a space-themed life dashboard that keeps track of all your projects" },
  { name: "Head of design", note: "a Claude Code plugin that picks the right design skill for each job" },
  { name: "My own small model", note: "fine-tuning an open-weights model to sort FixCity reports" },
  { name: "CloakOS", note: "an operating system for defensive hacking, built on Debian and co-developed with a friend" },
];

/** On the front page, under the finished projects. Its own words, without the names of AI tools, which only the Stack page has. */
export const building: { name: string; note: string; picture: "lodestar" | "cloakos" | "model" | "design" }[] = [
  { name: "Lodestar", note: "A space-themed life dashboard that keeps track of all your projects", picture: "lodestar" },
  { name: "CloakOS", note: "An operating system for defensive hacking, built on Debian with a friend", picture: "cloakos" },
  { name: "My own small model", note: "Fine-tuning an open-weights model to sort FixCity reports", picture: "model" },
  { name: "Head of design", note: "A plugin for AI coding tools that picks the right design skill for each job", picture: "design" },
];

export const pageTitle = (t?: string) =>
  t ? `${t} | ${person.name}` : `${person.name} | Web developer and AI product builder`;

const site = "https://portfolio.mosalah-77.workers.dev";

const CARDS = 2; // raise it when a card in public/og changes: an app that has shown the old picture for an address keeps it
/** A page's title and description, plus the tags that give its link a preview card when shared. */
export const pageMeta = (path: string, card: string, description: string, title?: string) => [
  { title: pageTitle(title) },
  { name: "description", content: description },
  { property: "og:title", content: pageTitle(title) },
  { property: "og:description", content: description },
  { property: "og:type", content: "website" },
  { property: "og:url", content: site + path },
  { property: "og:image", content: `${site}/og/${card}.png?${CARDS}` },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "627" },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:image", content: `${site}/og/${card}.png?${CARDS}` },
];
