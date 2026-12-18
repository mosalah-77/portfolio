import type { Project } from "./types.ts";

const start = { name: "agent-desk", width: 2400, height: 1462, alt: "The agent's first screen: a mattress pulled apart into its layers, beside a button that starts the fitting." };

export const agent: Project = {
  slug: "mattress-fitting-agent",
  name: "Mattress Fitting AI Agent",
  kind: "AI agent",
  line: "Asks six questions by text or voice, matches a mattress and books a demo fitting.",
  award: { title: "Winner, Best in Mattress & Sleep", detail: "Agent Games, a 72-hour hackathon in December 2026. 427 people registered and 118 shipped an agent.", short: ["Hackathon winner", "Best in Mattress & Sleep, Agent Games 2026"] },
  facts: [["Reply time", "1 to 3 seconds, down from 20 to 30"], ["Built with", "Agentplace, with custom code"], ["Demo", "Concept build, not affiliated with the store"]],
  // The agent runs on Agentplace and its code isn't public.
  links: [{ label: "Try the live agent", href: "https://bz8t5r8ywuzj.run.agentplace.io/" }, { label: "See the certificate", href: "/img/fitter-certificate-1400.webp" }],
  look: { ground: "#14405f", ink: "#ffffff", face: "Jost, sans-serif", weight: 700, tracking: "-0.015em" },
  paper: { ground: "#ffffff", ink: "#1f2a33", accent: "#1e557a", text: "Jost, sans-serif" },
  picture: start,
  more: [
    { name: "agent-result", width: 2400, height: 1462, alt: "The match: an organic latex mattress, why it fits the answers, and its layers." },
    { name: "agent-asks", width: 2400, height: 1462, alt: "Question two of six, with five drawn sleeping positions to pick from." },
  ],
  workings: ["wall-agent-flow", "wall-agent-tests", "wall-agent-speed"],
  steps: [
    "The shopper answers six questions, by tapping or by voice.",
    "The agent matches one of the store's own mattresses and shows it layer by layer.",
    "The shopper books a fitting, and a confirmation email goes out.",
  ],
  sections: [
    { title: "What it won", text: ["Agentplace named it the best agent in the Mattress & Sleep track at Agent Games: Main Street Edition, a 72-hour hackathon that ran from 4 to 7 December 2026."], facts: [["427", "people registered"], ["118", "shipped an agent"], ["1", "named Best in Mattress & Sleep"]], note: "A recommendation letter from Agentplace's CEO is available on request." },
    { title: "Worth a look", facts: [
      ["Replies in 1 to 3 seconds, down from 20 to 30", "The template agent took 20 to 30 seconds to load. I drew the fixed screens from code instead, so questions and matches now come back in 1 to 3 seconds."],
      ["Pressing Book twice still books once", "A double press makes one booking, one email and one row in the sheet."],
      ["Tested the way a customer would use it", "Seven customer scripts, and every line had to pass. The dry run caught 8 failures before launch. The live run caught 4 more, which I fixed and republished in about 20 minutes."],
      ["Every answer points to a source", "Each answer is tied to a page on the store's own site, and the build stops if a banned phrase gets into any uploaded file."],
      ["It never speaks for the store", "The organisers ruled on a demo badge, a not-affiliated line and never speaking as the store. Each ruling became a tested rule within hours."],
    ] },
    { title: "Where it stops", text: ["On a real phone the chat bar covered part of the page, and some buttons are smaller than a thumb wants: 20 to 28 pixels against the usual 44. Voice works, but it's a small button that deserves more room.", "Bookings go to my own demo calendar, inbox and sheet, not the store's."] },
    { title: "My decisions", text: ["A sold-out mattress still comes up as a match, with an honest sold-out label. I took the date stamp off the prices, because an old date makes a price look unreliable. New leads go into one sheet instead of an email for each order, and I turned down a design with eight agents as too heavy.", "Every screen was approved as a free mockup before any paid build, and I kept credits back for fixes after launch. The artwork was created from scratch, based on the real store's branding."], note: "Concept build, not affiliated with the store. The names and bookings in the demo are made up." },
  ],
  card: "agent",
};
