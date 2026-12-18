import { Link } from "react-router";
import { DarkPage } from "../components/dark-page";
import { pageTitle } from "../content";

export const meta = () => [{ title: pageTitle("Page not found") }, { name: "robots", content: "noindex" }];

export default function NotFound() {
  return (
    <DarkPage title="Page not found">
      <p className="not-found">That address isn't on this site. <Link to="/">Go to the front page</Link></p>
    </DarkPage>
  );
}
