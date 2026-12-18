import type { Project } from "./types.ts";

export const living = { name: "oriel-living-room-hd", width: 1920, height: 1406, alt: "A cream living room with two round rattan mirrors, from the studio's gallery." };
const rooms = [
  { name: "oriel-olive-room-hd", width: 1920, height: 1280, alt: "An olive sofa in a sunlit sitting room." },
  { name: "oriel-timber-kitchen-hd", width: 1920, height: 1280, alt: "A dark timber kitchen." },
  { name: "oriel-linen-bedroom-hd", width: 1920, height: 1280, alt: "A bedroom with linen bedding and hanging plants." },
];

export const oriel: Project = {
  slug: "oriel-and-reed",
  name: "Oriel & Reed",
  kind: "Website",
  line: "A site for a made-up interior design studio, with a gallery you can filter by room.",
  facts: [["Type", "Website"], ["Built with", "React, TypeScript and plain CSS"]],
  links: [{ label: "Visit the live site", href: "https://go.mosalah-77.workers.dev/oriel" }, { label: "Read the code", href: "https://go.mosalah-77.workers.dev/oriel-code" }],
  look: { ground: "#3b3f2c", ink: "#f4f0e7", face: '"Bodoni Moda", serif', weight: 500, tracking: "-0.02em" },
  paper: { ground: "#f4f0e7", ink: "#40442f", accent: "#6a5a2c", text: '"Hanken Grotesk", sans-serif' },
  workings: ["wall-oriel-filter", "wall-oriel-motion", "wall-oriel-checks"],
  picture: { name: "oriel-site", width: 2400, height: 1500, alt: "The studio's front page: its name set large over a cream living room." },
  more: [living, rooms[2]],
  card: "oriel",
  steps: [
    "The page shows every photo and keeps one piece of state: the room you picked.",
    "Picking a room updates that state, and React redraws the gallery with that room only.",
    "Opening a photo puts it in a native dialog that keeps keyboard focus inside.",
  ],
  sections: [
    { title: "A studio site, room by room", text: ["Oriel & Reed is a made-up interior design studio. The site has room concepts, a gallery you can filter by room, an image viewer that works from the keyboard and a consultation form that is clearly a demo: nothing is sent or saved."], pictures: rooms },
    { title: "Worth a look", facts: [
      ["The image viewer", "It opens as a native dialog, keeps keyboard focus inside and returns it to the picture you opened."],
      ["The form", "It checks each field, shows when it is sending, and has a state for failure as well as success."],
      ["Motion", "The hero moves with the scroll in plain CSS. Phones and reduced-motion visitors get it still."],
    ] },
    { title: "My decisions", text: ["I chose the project, set the goals and the visual design, then made CSS and TypeScript changes by hand and checked each one in the browser."], note: "Photographs by Spacejoy and Ali Moradi on Unsplash, used as reference images." },
  ],
};
