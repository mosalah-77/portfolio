// Draws the pictures on the front page's wall: how each project is made, in its own colours. Usage: npm run wall -- [name ...]
// Every excerpt comes from the project's own public code, data or test run. They are cut to fit, and nothing in them is made up.
// To add one, write it in `tiles` below, run this, and name the picture under `workings` in the project's file.
// Needs Google Chrome and cwebp (brew install webp).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const WIDTH = 1200, HEIGHT = 750; // the shape of a screen on the wall; drawn at twice this

const esc = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const WORDS = /^(const|let|function|return|if|else|for|new|export|async|await|throw|from|to|select|where|and|or|not|exists|then|end|raise|using|in|is|null|def|class|self|None|True|False)$/;
/** Comments, strings, keywords and calls, each in the tile's own colours. */
const paint = (code) => code.replace(/(\/\/[^\n]*|--[^\n]*|#[^\n]*(?=\n|$)|\/\*[\s\S]*?\*\/)|(`[^`]*`|'[^']*'|"[^"\n]*")|([A-Za-z_$][\w$]*)(\s*\()?|(\d[\d.]*)|([<>&])/g, (all, comment, string, word, call, number, sign) =>
  comment ? `<i>${esc(comment)}</i>` : string ? `<q>${esc(string)}</q>` : word ? (WORDS.test(word) ? `<b>${word}</b>` : call ? `<u>${word}</u>` : word) + (call ?? "") : number ? `<q>${number}</q>` : esc(sign));
const code = (title, text, size = 31) => ({ title, body: `<pre style="font-size:${size}px">${paint(text.trim())}</pre>` });

/** Boxes joined by wires: [label, x, y, width, kind] and [from, to]. */
const graph = (boxes, wires, high = 84) => {
  const out = (i) => [boxes[i][1] + boxes[i][3], boxes[i][2] + high / 2], into = (i) => [boxes[i][1], boxes[i][2] + high / 2];
  const lines = wires.map(([a, b, kind]) => {
    const [x, y] = out(a), [u, v] = into(b), bend = Math.max(40, Math.abs(u - x) / 2);
    return `<path class="${kind ?? ""}" d="M${x} ${y}C${x + bend} ${y} ${u - bend} ${v} ${u} ${v}"/><circle cx="${x}" cy="${y}" r="6"/><circle cx="${u}" cy="${v}" r="6"/>`;
  });
  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}">${lines.join("")}</svg>${boxes.map(([label, x, y, w, kind]) => `<div class="box ${kind ?? ""}" style="left:${x}px;top:${y}px;width:${w}px;height:${high}px">${label}</div>`).join("")}`;
};
const icon = (name) => `<img src="data:image/svg+xml;base64,${readFileSync(`public/icons/${name}.svg`).toString("base64")}">`;
const table = (rows, columns) => `<div class="table" style="grid-template-columns:${columns}">${rows.map((r, i) => r.map((c) => `<span class="${i ? "" : "head"}">${c}</span>`).join("")).join("")}</div>`;
const results = (lines) => `<ul class="tests">${lines.map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`;

// Colours: ground, words, comments, strings, keywords, calls, boxes and their words.
const mono = "'JetBrains Mono'";
const look = (ground, ink, quiet, string, key, call, box, boxInk, face = mono, weight = 700) => ({ ground, ink, quiet, string, key, call, box, boxInk, face, weight });
const looks = {
  agent: look("#14405f", "#ffffff", "#9dc3dc", "#ffd9a0", "#8fd0f5", "#ffffff", "#ffffff", "#14405f", "Jost"),
  agentPale: look("#e6eff5", "#14405f", "#4f7793", "#14405f", "#14405f", "#14405f", "#14405f", "#ffffff", "Jost"),
  crm: look("#191314", "#f7efe9", "#a89a95", "#ffb49f", "#ff7a5e", "#ffffff", "#2a2122", "#f7efe9", "'Hanken Grotesk'", 600),
  coral: look("#e9583f", "#1c1415", "#57201a", "#fff3ea", "#1c1415", "#1c1415", "#1c1415", "#ffffff", "'Hanken Grotesk'", 600),
  samepage: look("#1a3c9e", "#ffffff", "#b7c8ff", "#ffe08a", "#a9c3ff", "#ffffff", "#ffffff", "#0f1b40", "Figtree", 600),
  samepagePale: look("#eaf1fd", "#0f1b40", "#5c6a92", "#9a3b12", "#2553cc", "#0f1b40", "#ffffff", "#0f1b40", "Figtree", 600),
  night: look("#0e1a45", "#ffffff", "#a9b8ea", "#a7e3c0", "#7b9dff", "#ffffff", "#1c2c66", "#ffffff", "Figtree", 600),
  oriel: look("#f2ede2", "#33361f", "#85835f", "#9a4a2c", "#6a7140", "#33361f", "#33361f", "#f2ede2", "'Bodoni Moda'", 500),
  olive: look("#3b3f2c", "#f4f0e7", "#b9b898", "#f0c891", "#cfd6a4", "#ffffff", "#f4f0e7", "#33361f", "'Bodoni Moda'", 500),
  fixcity: look("#16293d", "#ffffff", "#93a9be", "#f3cf7c", "#e0b64f", "#ffffff", "#ffffff", "#16293d", "'Work Sans'", 600),
  gold: look("#d3a947", "#16293d", "#5a4713", "#16293d", "#16293d", "#16293d", "#16293d", "#ffffff", "'Work Sans'", 600),
  honeypot: look("#0b0e17", "#e8ecf8", "#7683a8", "#ff7aa8", "#4fe3f2", "#ffffff", "#141a2c", "#4fe3f2"),
  cyan: look("#4fe3f2", "#07222a", "#0c5660", "#8a0f44", "#07222a", "#07222a", "#07222a", "#4fe3f2"),
};

const tiles = {
  // The agent runs on Agentplace and its code isn't public, so these show its flow and how it was tested.
  "wall-agent-flow": { look: "agent", title: "One fitting", body: graph([
    ...["Size", "Sleeps on", "Feel", "Sleeps hot", "Budget", "Sits on"].map((q, i) => [q, 64, 138 + i * 92, 260, "quiet"]),
    ["The match", 484, 368, 250], ["Calendar", 880, 230, 256], ["Email", 880, 368, 256], ["Sheet", 880, 506, 256],
  ], [...[0, 1, 2, 3, 4, 5].map((i) => [i, 6]), [6, 7], [6, 8], [6, 9]], 72) },
  "wall-agent-speed": { look: "agentPale", title: "Time to a reply", body: `<div class="bars"><p>Template agent<s style="width:1072px">20 to 30 s</s></p><p>Screens drawn in code<br><s class="on" style="width:107px"></s><em>1 to 3 s</em></p></div>` },
  "wall-agent-tests": { look: "agent", title: "Seven customer scripts, every line has to pass", body: `<div class="sums"><p><strong>8</strong>failures caught in the dry run</p><p><strong>4</strong>more in the live run</p><p><strong>20 min</strong>to fix and republish</p></div>` },

  "wall-crm-workflow": { look: "crm", dots: true, title: "n8n, write one job", body: graph([
    ["Next person", 56, 150, 250], [`${icon("airtable")}Read Airtable`, 382, 150, 300], [`${icon("hubspot")}Read HubSpot`, 762, 150, 300],
    ["Recheck against live records", 56, 344, 440, "on"], ["What now?", 590, 344, 210],
    [`${icon("airtable")}Write to Airtable`, 56, 560, 330], [`${icon("hubspot")}Write to HubSpot`, 468, 560, 330], ["Report: written", 880, 560, 264],
    ["Wait it out", 900, 344, 220, "quiet"],
  ], [[0, 1], [1, 2], [3, 4], [4, 8, "dash"], [5, 6], [6, 7]]) + `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}"><path d="M1062 192C1170 192 1170 290 600 290C20 290 -10 386 56 386"/><path d="M800 386C880 386 880 494 480 494C20 494 -10 602 56 602"/></svg>` },
  "wall-crm-rules": { look: "coral", ...code("rules.js", String.raw`
// Egyptian mobiles become +201XXXXXXXXX. Anything
// else returns null (flagged, never matched on).
function normPhone(s) {
  let d = clean(s).replace(/[\s\-().]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  else if (d.startsWith('00')) d = d.slice(2);
  if (/^01\d{9}$/.test(d)) d = '2' + d;
  return /^201\d{9}$/.test(d) ? '+' + d : null;
}`, 34) },
  "wall-crm-run": { look: "crm", title: "Run log, 16 December 2026", body: `<ol class="log">${[
    ["03:51:31", "n8n collected the job."], ["03:51:39", "Fatma Gamal: 2 Airtable records updated, HubSpot contact created."], ["03:51:41", "Mohammed Ahmed: 2 Airtable records updated, HubSpot contact created."],
    ["03:51:46", "Pretend crash: n8n wrote Ziad Fawzy and stopped before it could report back.", 1], ["03:52:01", "n8n collected the job."], ["03:52:02", "Ziad Fawzy: both systems already hold these values, so nothing was written twice.", 2], ["03:52:10", "Finished: 7 of 7 written."],
  ].map(([at, t, k]) => `<li class="k${k ?? 0}"><time>${at}</time>${t}</li>`).join("")}</ol>` },

  "wall-samepage-data": { look: "samepage", title: "db/schema.ts", body: (() => {
    const box = (name, fields, x, y, w = 310) => `<div class="entity" style="left:${x}px;top:${y}px;width:${w}px"><h3>${name}</h3>${fields.map((f) => `<p>${f}</p>`).join("")}</div>`;
    return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}"><path d="M366 250H446M756 250H836M756 320C800 320 790 520 836 520M446 330C400 330 410 560 366 560"/></svg>`
      + box("workspaces", ["id", "run_id", "name"], 56, 150) + box("projects", ["id", "workspace_id", "state", "token", "latest_revision_id", "submitted_revision_id", "accepted_revision_id"], 446, 150)
      + box("versions", ["id", "project_id", "version", "body"], 836, 130) + box("approvals", ["id", "revision_id", "actor"], 836, 440) + box("receipts", ["operation_key", "digest", "result"], 56, 460);
  })() },
  "wall-samepage-access": { look: "samepagePale", ...code("lib/workflow.ts", `
const row = await db.prepare(\`SELECT p.*
  FROM projects p JOIN memberships m
  ON m.workspace_id=p.workspace_id
  WHERE p.id=? AND m.run_id=? AND m.persona=?\`)
  .bind(projectId, a.runId, a.personaId)
  .first<ProjectRow>();
if (!row) throw new PortalError(404,
  'This project is unavailable. Check the link
   or switch demo persona.');
return row;`, 34) },
  "wall-samepage-tests": { look: "night", title: "node --test", body: results(["overlapping identical save retries return one successful operation", "a failed conditional approval cannot leave an approval, receipt or event", "a brief sent back needs a change before it can be sent as the next version", "approval is shown against the version that was sent", "an uncertain network failure remains retryable", "malformed shapes do not reach storage"]) + `<p class="total">23 tests, 23 pass</p>` },

  "wall-oriel-filter": { look: "oriel", ...code("src/App.tsx", `
const [room, setRoom] = useState('All rooms');
const rooms = ['All rooms',
  ...new Set(projects.map(project => project.room))];

{rooms.map(option =>
  <button type="button" key={option}
    aria-controls="project-results"
    aria-pressed={room === option}
    onClick={() => setRoom(option)}>
    {option}
  </button>)}`, 34) },
  "wall-oriel-motion": { look: "olive", ...code("src/styles.css", `
.hero-title, .hero-image {
  animation-timeline: scroll(root block);
  animation-range: 0px 12rem;
}
@keyframes hero-title-recede {
  from { transform: translateY(0) scale(1); }
  to { transform: translateY(-8px) scale(.98); }
}
@keyframes hero-image-open {
  from { transform: scale(.97); }
  to { transform: scale(1); }
}`, 31) },
  "wall-oriel-checks": { look: "oriel", title: "Every page, measured at 1440 and 390", body: table([
    ["Page", "Desktop", "Phone", "Layout shift"], ["Home", "753.7 KiB", "290.2 KiB", "0.000"], ["Projects", "469.6 KiB", "229.8 KiB", "0.000"], ["Olive room", "412.7 KiB", "172.9 KiB", "0.000"], ["Linen bedroom", "345.1 KiB", "152.7 KiB", "0.000"], ["Studio", "121.2 KiB", "120.7 KiB", "0.000"], ["Contact", "121.2 KiB", "120.7 KiB", "0.000"],
  ], "1.5fr 1fr 1fr 1fr") },

  "wall-fixcity-rule": { look: "fixcity", ...code("staff_handoff.sql", `
if r.workspace_id is null and not exists (
  select 1 from public.profiles p where p.id=uid and
    ((p_status='assigned' and p.is_admin) or
     (p_status in ('in_progress','resolved')
      and p.is_governor
      and p.governor_district=r.district))) then
  raise insufficient_privilege using message=
    'Staff review hands off reports; the assigned
     district records repairs';
end if;`, 33) },
  "wall-fixcity-states": { look: "gold", title: "One report, and who may move it", body: graph([["pending", 56, 200, 230], ["assigned", 356, 320, 230], ["in_progress", 640, 440, 250], ["resolved", 930, 560, 214]], [[0, 1], [1, 2], [2, 3]], 92) + [["Resident reports", 56, 158], ["Staff hand it over", 356, 278], ["District repairs", 640, 398], ["Note and photo", 930, 518]].map(([t, x, y]) => `<p class="at" style="left:${x}px;top:${y}px">${t}</p>`).join("") },
  "wall-fixcity-words": { look: "fixcity", title: "translations.dart", body: table([["en", "ar"], ["Submit Report", "تقديم بلاغ"], ["Track Reports", "متابعة البلاغات"], ["Pending", "قيد الانتظار"], ["Sent to district", "أُحيل إلى الحي"], ["In Progress", "جارٍ العمل"], ["Resolved", "تم الحل"]], "1fr 1fr").replace('class="table"', 'class="table two"') },

  "wall-honeypot-login": { look: "honeypot", ...code("honeypot.py", `
def check_auth_password(self, username, password):
    self.tries += 1
    success = password in WEAK_PASSWORDS
    event("login", ip=self.ip, user=username,
          password=password, success=success)
    if success:
        self.user = username
        return paramiko.AUTH_SUCCESSFUL
    if self.tries >= MAX_TRIES:
        event("too_many_tries", ip=self.ip)
        self.transport.close()
    return paramiko.AUTH_FAILED`, 31) },
  "wall-honeypot-shell": { look: "honeypot", title: "ssh -p 2222 root@127.0.0.1", body: `<pre style="font-size:33px">root@127.0.0.1's password:
<q>Permission denied, please try again.</q>
root@127.0.0.1's password:
Welcome to Ubuntu 24.04.1 LTS

<b>root@ubuntu:~#</b> whoami
root
<b>root@ubuntu:~#</b> cat /etc/shadow
cat: /etc/shadow: No such file or directory
<b>root@ubuntu:~#</b> <span class="caret"></span></pre>` },
  "wall-honeypot-log": { look: "cyan", title: "honeypot.jsonl", body: `<pre style="font-size:31px">${[["login", `"password": "nope", "success": false`], ["login", `"password": "123456", "success": true`], ["command", `"command": "whoami"`], ["command", `"command": "uname -a"`], ["command", `"command": "wget something"`], ["command", `"command": "exit"`]].map(([k, t]) => `{"event": <b>"${k}"</b>, ${t}}`).join("\n\n")}</pre>` },
};

const face = (family, file, weight) => `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${readFileSync(`public/fonts/${file}.woff2`).toString("base64")})}`;
const fonts = [["'JetBrains Mono'", "jetbrains-mono", "400 700"], ["Jost", "jost", "100 900"], ["'Hanken Grotesk'", "hanken-grotesk", "100 900"], ["Figtree", "figtree", "300 900"], ["'Bodoni Moda'", "bodoni-moda-500", "500"], ["'Work Sans'", "work-sans", "400 700"]].map((f) => face(...f)).join("");

const page = ({ look: name, title, body, dots }) => {
  const c = looks[name];
  return `<!doctype html><meta charset="utf-8"><style>${fonts}
*{box-sizing:border-box;margin:0;padding:0;font-weight:inherit;font-style:normal;text-decoration:none;quotes:none}
body{position:relative;width:${WIDTH}px;height:${HEIGHT}px;overflow:hidden;background:${c.ground};color:${c.ink};font-family:${c.face},sans-serif;font-weight:${c.weight};font-size:30px;line-height:1.35;-webkit-font-smoothing:antialiased}
body{background-image:${dots ? `radial-gradient(${c.box} 2.2px,transparent 2.4px)` : "none"};background-size:30px 30px}
h1{position:absolute;left:56px;top:44px;font-size:34px;line-height:1.2}
pre{position:absolute;left:56px;right:40px;top:132px;font-family:'JetBrains Mono';font-weight:500;font-variant-ligatures:none;line-height:1.56;white-space:pre}
i{color:${c.quiet}} q{color:${c.string}} b{color:${c.key};font-weight:700} u{color:${c.call};font-weight:700}
svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:${c.key};stroke-width:3.5} circle{fill:${c.ground}} .dash{stroke-dasharray:10 9}
.box{position:absolute;z-index:1;display:flex;align-items:center;gap:14px;padding:0 22px;border-radius:8px;background:${c.box};color:${c.boxInk};font-size:29px;line-height:1.1;white-space:nowrap}
.box img{width:30px;height:30px}
.box.on{background:${c.key};color:${c.ground}} .box.quiet{background:none;box-shadow:inset 0 0 0 2.5px ${c.key};color:${c.ink}}
.bars{position:absolute;left:64px;right:64px;top:170px;display:grid;gap:56px} .bars p{font-size:36px} .bars s{display:flex;align-items:center;height:124px;margin-top:16px;padding-left:30px;border-radius:8px;background:#b9cfdd;font-size:60px} .bars s.on{display:inline-flex;vertical-align:middle;background:${c.ink}} .bars em{display:inline-block;margin:16px 0 0 30px;font-size:60px;vertical-align:middle;line-height:124px}
.sums{position:absolute;left:56px;right:56px;top:262px;display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:36px} .sums p{border-top:3px solid ${c.quiet};padding-top:22px;font-size:32px;line-height:1.25} .sums strong{display:block;font-size:150px;line-height:1.05;letter-spacing:-.03em;white-space:nowrap}
.log{position:absolute;left:56px;right:56px;top:128px;list-style:none;font-size:29px;font-weight:500} .log li{display:grid;grid-template-columns:170px 1fr;padding:13px 0;border-top:1.5px solid #3a2e2f;line-height:1.3} .log time{font-family:'JetBrains Mono';font-size:26px;color:${c.quiet};line-height:38px} .log .k1{color:${c.key}} .log .k2{color:${c.string}}
.entity{position:absolute;z-index:1;border-radius:8px;overflow:hidden;background:${c.box};color:${c.boxInk};font-size:22px;font-family:'JetBrains Mono';font-weight:500;padding-bottom:10px} .entity h3{padding:10px 18px;margin-bottom:8px;background:#0f1b40;color:#fff;font:600 28px Figtree} .entity p{padding:3px 18px;white-space:nowrap}
.tests{position:absolute;left:56px;right:56px;top:132px;list-style:none;font-size:32px;font-weight:500;display:grid;gap:17px} .tests li{display:grid;grid-template-columns:50px 1fr;line-height:1.22} .tests li::before{content:"\\2713";color:${c.string};font-family:'JetBrains Mono';font-weight:700}
.total{position:absolute;right:56px;top:46px;color:${c.string};font-size:32px}
.table{position:absolute;left:56px;right:56px;top:124px;display:grid;font-size:34px} .table span{padding:17px 0;border-top:1.5px solid color-mix(in srgb,${c.ink} 30%,transparent)} .table .head{color:${c.quiet};border:0;padding:6px 0 12px;font-size:28px} .table.two span:nth-child(even){direction:rtl;font-family:'Geeza Pro',sans-serif;color:${c.string}} .table.two span{font-size:38px;padding:13px 0} .table.two .head{font-size:28px;font-family:inherit}
.at{position:absolute;font-size:28px;white-space:nowrap}
.caret{display:inline-block;width:20px;height:38px;background:${c.key};vertical-align:-6px}
</style><h1>${title}</h1>${body}`;
};

const wanted = process.argv.slice(2), names = wanted.length ? wanted : Object.keys(tiles), dir = mkdtempSync(join(tmpdir(), "wall-"));
for (const name of names) {
  if (!tiles[name]) throw new Error(`No tile called ${name}`);
  const html = join(dir, `${name}.html`), shot = join(dir, `${name}.png`);
  writeFileSync(html, page(tiles[name]));
  execFileSync(CHROME, ["--headless=new", "--hide-scrollbars", `--user-data-dir=${join(dir, "chrome")}`, "--force-device-scale-factor=2", `--window-size=${WIDTH},${HEIGHT}`, `--screenshot=${shot}`, `file://${html}`], { stdio: "ignore" });
  console.log(execFileSync("sh", ["scripts/picture.sh", shot, name], { encoding: "utf8" }).trim());
}
rmSync(dir, { recursive: true });
