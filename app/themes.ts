import type { CSSProperties } from "react";

// How each project looks: its ground, ink and typeface come from the project's own design.
// The page, its scene on the front page, its sheet in the stack and the pointer all read from here.
export const ids = ["fitter", "samepage", "oriel", "fixcity", "honeypot"] as const;
export type ProjectId = (typeof ids)[number];

type Theme = {
  ground: string;
  ink: string;
  /** The title, when it isn't in the ink colour. */
  title?: string;
  face: string;
  weight: number;
  tracking: string;
  leading?: number;
  /** The face its running text is set in. */
  text: string;
  accent: string;
  accentInk: string;
  /** Behind the screenshot on its sheet. */
  mat: string;
  /** The sheet's edges: along the foot, on the right, and on the left where the light is. */
  edge: [string, string, string];
  /** Its mark, its line and the ground's lines while it is pointed at on the front page. */
  tint: string;
  /** The front page's colour while it is pointed at. */
  flood: string;
};

export const themes: Record<ProjectId, Theme> = {
  fitter: { ground: "#1e557a", ink: "#ffffff", face: "Jost, sans-serif", weight: 700, tracking: "-0.015em", text: "Jost, sans-serif", accent: "#1e557a", accentInk: "#fff", mat: "#fff", edge: ["#8fa6bf", "#7d95b0", "#dfe8f1"], tint: "#8fc0e2", flood: "#1e557a" },
  samepage: { ground: "#eef4fc", ink: "#0f1b40", face: "Figtree, sans-serif", weight: 600, tracking: "-0.045em", text: "Figtree, sans-serif", accent: "#2553cc", accentInk: "#fff", mat: "#2553cc", edge: ["#15348f", "#122c7a", "#4a74e0"], tint: "#7b9dff", flood: "#142f7d" },
  oriel: { ground: "#f4f0e7", ink: "#4b4f38", face: '"Bodoni Moda", serif', weight: 500, tracking: "-0.02em", text: '"Hanken Grotesk", sans-serif', accent: "#4b4f38", accentInk: "#f4f0e7", mat: "#4b4f38", edge: ["#2f3222", "#282b1d", "#6a6f52"], tint: "#d9cfb6", flood: "#2e311f" },
  fixcity: { ground: "#16293d", ink: "#ffffff", face: '"Work Sans", sans-serif', weight: 600, tracking: "-0.04em", text: '"Work Sans", sans-serif', accent: "#d6b25e", accentInk: "#16293d", mat: "#d6b25e", edge: ["#9a7a34", "#86692b", "#ecd08a"], tint: "#d6b25e", flood: "#3f3313" },
  honeypot: { ground: "#0b0e17", ink: "#4fe3f2", title: "#fff", face: '"JetBrains Mono", monospace', weight: 500, tracking: "-0.05em", leading: 1.04, text: '"JetBrains Mono", monospace', accent: "#4fe3f2", accentInk: "#0b0e17", mat: "#0b0e17", edge: ["#1a5560", "#174a54", "#2f8f9c"], tint: "#4fe3f2", flood: "#04060b" },
};

export const NIGHT = "#0c1532";
export const PAPER = "#eef4fc";

const vars = (v: Record<string, string | number>) => v as CSSProperties;
const type = (t: Theme) => ({ "--face": t.face, "--weight": t.weight, "--tracking": t.tracking, "--text-face": t.text });

export const sceneStyle = (id: ProjectId) => {
  const t = themes[id];
  return vars({ ...type(t), "--ground": t.ground, "--ink": t.ink, "--leading": t.leading ?? 0.98, "--dim": `color-mix(in srgb, ${t.ink} 68%, transparent)`, "--rule": `color-mix(in srgb, ${t.ink} 24%, transparent)` });
};

/** `under` is the project whose scene the sheet waits in front of. */
export const sheetStyle = (id: ProjectId, under?: ProjectId) => {
  const t = themes[id];
  return vars({ "--focus": t.ink, "--mat": t.mat, "--side-foot": t.edge[0], "--side-right": t.edge[1], "--side-left": t.edge[2], "--slab-tint": under ? themes[under].ground : NIGHT });
};

export const pageStyle = (id: ProjectId) => {
  const t = themes[id];
  const light = id === "fitter"; // the agent's page is white, like the agent's own screens
  const ink = light ? "#272727" : t.ink;
  return vars({ ...type(t), "--paper": light ? "#fff" : t.ground, "--ink": ink, "--body": id === "honeypot" ? "#e8ecf8" : ink, "--accent": t.accent, "--accent-ink": t.accentInk });
};

/** The colours and face of the project a link or the curtain leads to; without one, the front page's own. */
export const nextStyle = (id?: ProjectId) => {
  const t = id && themes[id];
  return vars(t ? { "--next-ground": t.ground, "--next-ink": t.title ?? t.ink, "--next-face": t.face, "--next-weight": t.weight, "--next-tracking": t.tracking } : { "--next-ground": NIGHT, "--next-ink": PAPER, "--next-face": "var(--display)", "--next-weight": 600, "--next-tracking": "-0.04em" });
};

/**
 * For a route's `links`: fetches a typeface before the stylesheet asks for it. Only in the built HTML, because by the
 * time a visitor moves from page to page the typeface has long been fetched.
 */
export const fontLink = (name: string) =>
  import.meta.env.SSR ? [{ rel: "preload", href: `/fonts/${name}.woff2`, as: "font", type: "font/woff2", crossOrigin: "anonymous" as const }] : [];
