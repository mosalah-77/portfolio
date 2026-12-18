import { Leads } from "../passage";
import { pageTitle } from "../site";
import { Plain } from "./parts";

export const meta = () => [{ title: pageTitle("Page not found") }, { name: "robots", content: "noindex" }];

export default function NotFound() {
  return <Plain title="Page not found"><p className="lost">That address isn't on this site. <Leads to="/">Go to the front page</Leads></p></Plain>;
}
