import { DarkPage } from "../components/dark-page";
import { answers, pageMeta } from "../content";

export const meta = () => pageMeta("/how-i-work", "portfolio", "Questions I get asked about how I build software, and my answers.", "How I work");

export default function HowIWork() {
  return (
    <DarkPage title="How I work">
      <dl className="stack-list answers">{answers.map((x) => <div key={x.q}><dt>{x.q}</dt><dd>{x.a.map((t) => <p key={t}>{t}</p>)}</dd></div>)}</dl>
    </DarkPage>
  );
}
