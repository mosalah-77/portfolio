import type { Project } from "./types.ts";

export const crm: Project = {
  slug: "crm-cleanup",
  name: "CRM Cleanup",
  kind: "n8n automation",
  line: "Finds students entered twice, even when one entry is in Arabic and the other in English. A person approves each match, then n8n updates Airtable and HubSpot.",
  facts: [["Type", "n8n automation"], ["Built with", "n8n in Docker, Airtable, HubSpot and Cloudflare Workers"], ["Data", "Made-up students, real CRM accounts"]],
  links: [{ label: "Try the live demo", href: "https://crm-cleanup.mosalah-77.workers.dev" }, { label: "Read the code", href: "https://github.com/mosalah-77/crm-cleanup-tool" }],
  look: { ground: "#e9583f", ink: "#1c1415", face: '"Hanken Grotesk", sans-serif', weight: 600, tracking: "-0.045em" },
  paper: { ground: "#191314", ink: "#f7efe9", accent: "#ff7a5e", text: '"Hanken Grotesk", sans-serif' },
  picture: { name: "crm-match", width: 2400, height: 1367, alt: "Two records of one student, one in Arabic and one in English, joined by wires into a single record that leads on to Airtable and HubSpot." },
  more: [
    { name: "crm-written", width: 2400, height: 1500, alt: "A finished run: seven of seven students written, with n8n's log underneath." },
    { name: "crm-hubspot", width: 2400, height: 1467, alt: "A student already in HubSpot matched with the same one from a partner, with a choice of which status to keep." },
  ],
  workings: ["wall-crm-workflow", "wall-crm-run", "wall-crm-rules"],
  steps: [
    "The page shows two records that look like one student, with the email or phone they share in colour.",
    "A person decides. n8n reads the live records again, then writes to Airtable and HubSpot.",
    "Undo puts the old values back, newest first, and skips any record edited after the run.",
  ],
  sections: [
    { title: "What can go wrong", text: ["You can set off each of these from the demo page."], facts: [
      ["n8n crashes halfway", "On restart it finds the new values already there and moves on, so nobody is written twice."],
      ["Someone edits a record after you reviewed it", "n8n compares every field with what you saw. If one differs, it skips that person and says so."],
      ["The CRM says \"too many requests\"", "n8n reads the waiting time from the reply, waits, then reads the records again before it retries."],
      ["You approved the wrong match", "Every run can be undone."],
    ] },
    { title: "How it decides", text: ["There is no AI in the matching. A short list of rules runs in order and the first one that fits decides. A shared name is never enough to call two records the same: without an email or a phone in common, a person checks or they stay apart.", "On three test lists with 230 records, the rules marked 22 pairs as the same person and all 22 were right. They sent 11 pairs to a person and missed 3."], note: "I wrote the lists myself, so this shows the rules do what I meant. It doesn't predict how they would do on a real company's data." },
    { title: "Where it stops", text: ["n8n runs in Docker, in OrbStack on my Mac. When the Mac is asleep the page says so, keeps your job for up to 24 hours and offers a recorded run to watch.", "n8n reads a record and writes to it about a second later. An edit inside that second would be overwritten."] },
    { title: "My decisions", text: ["I kept it on a separate test account so a demo could never touch real contacts, and the first version only read records and wrote nothing.", "Putting the demo list back to its start is the only step that deletes records, so I approved how it works before it was built. I picked the look from three mockups: the page is drawn like the n8n workflow behind it."], note: "The training centre and its students are made up. The Airtable base and the HubSpot account are real." },
  ],
  card: "crm",
};
