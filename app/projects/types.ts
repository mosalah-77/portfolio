/** A picture in public/img, saved as `name.webp` and, at half the width, `name-small.webp` (`npm run picture` makes both). */
export type Picture = { name: string; width: number; height: number; alt: string };
export type Clip = { file: string; poster: string; width: number; height: number; label: string };

/** One part of a project's page. Use whichever of these it needs; they show in this order. */
export type Section = {
  title: string;
  text?: string[];
  /** A list of claims, each with its detail. */
  facts?: [claim: string, detail: string][];
  /** A terminal or a log, line by line. The lines light up in turn as the page is scrolled; `at` says with which line of the first list each of these does. Two spaces start a new column. */
  log?: { title: string; lines: string[]; at?: number[] }[];
  clip?: Clip;
  pictures?: Picture[];
  note?: string;
};

/** Everything the site knows about one project. Its stop on the front page, its page and its place in the list all come from this. */
export type Project = {
  /** Its address: /slug */
  slug: string;
  name: string;
  /** What it is, in two or three words. */
  kind: string;
  /** One or two sentences. */
  line: string;
  /** What it won, who gave it and how many took part. `short` is for the first screen, for somebody who has never heard of it: what kind of prize, then which. */
  award?: { title: string; detail: string; short: [what: string, which: string] };
  facts: [label: string, value: string][];
  links: { label: string; href: string }[];
  /** Colours and type from the project's own design. The type must be one of the faces in site.css. */
  look: { ground: string; ink: string; face: string; weight: number; tracking: string };
  /** What its page is written on, under the first screen: the background, the words, one strong colour and the face for running text. Left out, it is a dark tint of the project's colour. */
  paper?: { ground: string; ink: string; accent: string; text?: string };
  /** The picture the front page stops at and the project's page opens with. Landscape works best. */
  picture: Picture;
  /** More screens of the finished thing. They show in the glass on the front page. */
  more?: Picture[];
  /** How it is made: code, data, a workflow. These are the names of up to three pictures for the wall on the front page; `npm run wall` draws them. Without them the wall shows its screens. */
  workings?: string[];
  /** How it works, in three steps. A project can have something to try beside them: see app/figures. */
  steps: string[];
  sections: Section[];
  /** Its link preview, public/og/card.png. The site's own is used when there isn't one. */
  card?: string;
};
