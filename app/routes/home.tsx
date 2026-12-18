import { person, pageMeta } from "../content";

export const meta = () => pageMeta("/", "portfolio", person.intro);

/** The front page is always mounted, in root.tsx, so there is nothing to lie over it here. */
export default function Home() {
  return null;
}
