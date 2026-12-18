import type { ReactNode } from "react";
import { building } from "../site";

// What I'm making next, under the finished projects on the front page. None has screens yet, so each has a drawing made from what it really is.

/** The same small stars every time, so the page renders the same on the server and in the browser. */
const sky = (() => {
  let seed = 7;
  const next = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 80 }, () => [next() * 480, next() * 300, 0.4 + next() * 0.9, 0.2 + next() * 0.6]);
})();

// Lodestar keeps track of all my projects, so its sky is them: each star one of mine, in its own colour, and the lodestar in the middle.
// [x, y, colour, name, whether its name is written and on which side, whether it is still being made]
const stars: [number, number, string, string, "left" | "right" | "", boolean?][] = [
  [238, 60, "#7fa4ff", "Samepage", "left"], [352, 70, "#e5c477", "FixCity", "right"], [196, 124, "#9fe3c8", "CloakOS", "left", true],
  [436, 36, "#f1efea", "Head of design", "left", true], [120, 100, "#8fc0e2", "Mattress agent", ""], [170, 36, "#ff8a6b", "CRM Cleanup", ""],
  [392, 128, "#d9cfb6", "Oriel & Reed", ""], [262, 134, "#4fe3f2", "SSH Honeypot", ""], [450, 96, "#e5c477", "My model", "", true],
];
const Lodestar = () => (
  <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs>
      <radialGradient id="bl-sky" cx="62%" cy="28%" r="90%"><stop offset="0" stopColor="#1c3261" /><stop offset=".55" stopColor="#0e1a37" /><stop offset="1" stopColor="#070c1b" /></radialGradient>
      <radialGradient id="bl-glow"><stop offset="0" stopColor="#fff3d6" stopOpacity=".95" /><stop offset=".3" stopColor="#f2deb0" stopOpacity=".35" /><stop offset="1" stopColor="#f2deb0" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="480" height="300" fill="url(#bl-sky)" />
    {sky.map(([x, y, r, o], i) => <circle key={i} cx={x} cy={y} r={r} fill="#dfe9ff" opacity={o} />)}
    <g fill="none" stroke="#a9c6ff" strokeOpacity=".13"><circle cx="300" cy="86" r="58" /><circle cx="300" cy="86" r="106" /><circle cx="300" cy="86" r="160" strokeDasharray="1.5 6" /></g>
    {stars.map(([x, y, c, name, side, soon]) => (
      <g key={name}>
        <circle cx={x} cy={y} r="9" fill="none" stroke={c} strokeOpacity={soon ? 0.45 : 0.28} strokeDasharray={soon ? "2 3" : undefined} />
        <circle cx={x} cy={y} r={soon ? 2.2 : 3.2} fill={c} />
        {side && <text x={x + (side === "left" ? -14 : 14)} y={y + 4} textAnchor={side === "left" ? "end" : "start"} fontFamily="Figtree, sans-serif" fontSize="12.5" fontWeight="500" fill="#dfe9ff" fillOpacity={soon ? 0.5 : 0.68}>{name}</text>}
      </g>
    ))}
    <circle cx="300" cy="86" r="44" fill="url(#bl-glow)" />
    <circle cx="300" cy="86" r="4.5" fill="#fffaf0" />
    <path d="M300 64 V108 M278 86 H322" stroke="#fffaf0" strokeOpacity=".55" strokeWidth=".8" />
  </svg>
);

// CloakOS's own boot menu (config/grub.cfg in its repo): its three entries, light grey on black, the chosen one in its teal.
const CloakOS = () => (
  <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs><radialGradient id="bc-crt" cx="50%" cy="35%" r="75%"><stop offset="0" stopColor="#111614" /><stop offset="1" stopColor="#030404" /></radialGradient></defs>
    <rect width="480" height="300" fill="url(#bc-crt)" />
    <g fontFamily="'JetBrains Mono', ui-monospace, monospace" fontSize="10.5" fill="#b9bdbb">
      <text x="270" y="42" textAnchor="middle" fillOpacity=".75">GNU GRUB  version 2.12</text>
      <rect x="40" y="64" width="400" height="80" fill="none" stroke="#b9bdbb" strokeOpacity=".55" />
      <rect x="46" y="71" width="388" height="19" fill="#22b3ae" />
      <text x="54" y="84" fill="#050606" fontWeight="600">*Cloak</text>
      <text x="54" y="107">Cloak, forget everything (do not use a persistence disk)</text>
      <text x="54" y="130">Cloak, show every boot message</text>
      <text x="240" y="164" textAnchor="middle" fontSize="9.5" fillOpacity=".5">The highlighted entry will be executed automatically in 3s.</text>
    </g>
  </svg>
);

// The model will sort FixCity's reports, so this is one report and FixCity's own four kinds of problem, with the one it picks lit.
const kinds = [["Roads", "الطرق"], ["Cleanliness", "النظافة"], ["Lighting", "الإنارة"], ["Sewage", "الصرف الصحي"]];
const Model = () => (
  <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs><linearGradient id="bm-ground" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1d3552" /><stop offset="1" stopColor="#0d1a29" /></linearGradient></defs>
    <rect width="480" height="300" fill="url(#bm-ground)" />
    <g fontFamily="'Work Sans', sans-serif">
      <rect x="34" y="70" width="190" height="66" rx="12" fill="#ffffff" />
      <text x="210" y="97" textAnchor="start" direction="rtl" fontSize="15" fontWeight="600" fill="#16293d">حفرة كبيرة أمام المدرسة</text>
      <text x="48" y="122" fontSize="10.5" fill="#5b6b7c">A big pothole outside the school</text>
      <path d="M224 98 C240 98 236 58 250 58" fill="none" stroke="#d6b25e" strokeWidth="1.5" strokeDasharray="3 3" />
      {kinds.map(([en, ar], i) => {
        const x = 252 + (i % 2) * 98, y = 30 + Math.floor(i / 2) * 64, on = i === 0;
        return (
          <g key={en}>
            <rect x={x} y={y} width="90" height="56" rx="10" fill={on ? "#d6b25e" : "#ffffff"} fillOpacity={on ? 1 : 0.07} stroke={on ? "#f0d48c" : "#ffffff"} strokeOpacity={on ? 1 : 0.14} />
            <text x={x + 12} y={y + 24} fontSize="12.5" fontWeight="600" fill={on ? "#16293d" : "#e8edf3"} fillOpacity={on ? 1 : 0.75}>{en}</text>
            <text x={x + 78} y={y + 44} textAnchor="start" direction="rtl" fontSize="11.5" fill={on ? "#16293d" : "#e8edf3"} fillOpacity={on ? 0.8 : 0.5}>{ar}</text>
          </g>
        );
      })}
    </g>
  </svg>
);

// The plugin answers every design job in three lines. This is its answer to "make it feel premium", from its own table.
const Design = () => (
  <svg viewBox="0 0 480 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
    <defs><radialGradient id="bd-ground" cx="40%" cy="15%" r="95%"><stop offset="0" stopColor="#2c2723" /><stop offset="1" stopColor="#121110" /></radialGradient></defs>
    <rect width="480" height="300" fill="url(#bd-ground)" />
    <g fontFamily="Figtree, sans-serif">
      <rect x="266" y="26" width="168" height="28" rx="14" fill="#ffffff" fillOpacity=".09" />
      <text x="282" y="45" fontSize="13" fill="#f1efea" fillOpacity=".85">make it feel premium</text>
      <g transform="translate(0 -14)">
      <g transform="rotate(4 330 128)"><rect x="196" y="78" width="250" height="58" rx="9" fill="#2f2a26" stroke="#ffffff" strokeOpacity=".09" /><text x="212" y="112" fontSize="12" fill="#f1efea" fillOpacity=".55">Also fits   —</text></g>
      <g transform="rotate(-3 300 120)"><rect x="150" y="92" width="270" height="62" rx="9" fill="#3a342f" stroke="#ffffff" strokeOpacity=".1" /><text x="166" y="128" fontSize="12" fill="#f1efea" fillOpacity=".7">Support   apple-design</text></g>
      <rect x="44" y="104" width="300" height="88" rx="10" fill="#f1efea" />
      <text x="62" y="128" fontSize="10.5" fontWeight="700" letterSpacing="1.2" fill="#8a7f72">LEAD</text>
      <text x="62" y="154" fontFamily="'JetBrains Mono', ui-monospace, monospace" fontSize="15" fontWeight="600" fill="#0c0d0f">high-end-visual-design</text>
      <text x="62" y="176" fontSize="11.5" fill="#5b544c">because you asked for a premium look</text>
      <circle cx="320" cy="126" r="10" fill="#f2deb0" /><path d="M315 126.5 l3.6 3.6 l6.4 -7.2" fill="none" stroke="#14293a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  </svg>
);

const pictures: Record<(typeof building)[number]["picture"], () => ReactNode> = { lodestar: Lodestar, cloakos: CloakOS, model: Model, design: Design };

export function Building() {
  return (
    <section className="soon" aria-labelledby="soon">
      <div className="soon-head">
        <h3 id="soon">Building now</h3>
        <p>What I'm making next. Each gets its own page when it's done.</p>
      </div>
      <ul>
        {building.map(({ name, note, picture }) => {
          const Picture = pictures[picture];
          return (
            <li key={name}>
              <Picture />
              <span className="tag">In progress</span>
              <div className="label"><b>{name}</b><span>{note}</span></div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
