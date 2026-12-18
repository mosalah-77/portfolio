import { useEffect, useRef, type PointerEvent } from "react";
import { Link, Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";
import { EmailMe, ROOM } from "./pages/parts";
import { Leads, Passages } from "./passage";
import { newTab, person } from "./site";
import "./site.css";

const font = (name: string) => ({ rel: "preload", href: `/fonts/${name}.woff2`, as: "font", type: "font/woff2", crossOrigin: "anonymous" as const });
export const links = () => [{ rel: "icon", href: "/favicon.svg", type: "image/svg+xml" }, font("redaction-700"), font("figtree"), { rel: "prefetch", href: "/img/wall.webp", as: "image" }];

// Runs before the first paint. Without it, or on a very short screen, the front page is a plain list.
// An address typed with capitals (/FixCity) goes to the page itself, always on this site (a full address, so //other.site can't lead away): Cloudflare answers it with the "not found" page, while the router would open the project on top.
// "bends": Chromium, the one engine that can bend what lies behind the header glass (see Bend)
// If the front page's own scripts fail to load, or six seconds pass without them, "fly" comes off again and the page is that plain list: without them nothing would put the list in its place or show a project.
const flag = `{const d=document.documentElement;if(matchMedia("(min-height: 480px)").matches){d.classList.add("fly");const plain=()=>{document.querySelector(".flight:not(.on)")&&d.classList.remove("fly")};addEventListener("error",e=>{(e.target.tagName==="SCRIPT"||e.target.rel==="modulepreload")&&plain()},true);setTimeout(plain,6000)}}"userAgentData"in navigator&&document.documentElement.classList.add("bends");let u=new URL(location.href);u.pathname=u.pathname.toLowerCase().replace(/^[/]+/,"/");u.href!==location.href&&location.replace(u.href)`;

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="color-scheme" content="dark" />
        <meta name="theme-color" content={ROOM} />
        <Meta />
        <Links />
        <script dangerouslySetInnerHTML={{ __html: flag }} />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

/** Where the drop of glass can't take hold of a link, a small piece of glass slides under the one the pointer is on, or the finger presses. */
function aim(e: PointerEvent<HTMLElement>) {
  const menu = e.currentTarget, a = (e.target as Element).closest<HTMLElement>("a:not(.cta)"), lens = menu.firstElementChild as HTMLElement;
  if (!a) return void menu.classList.remove("aimed");
  menu.style.setProperty("--lx", `${a.offsetLeft}px`);
  menu.style.setProperty("--lw", `${a.offsetWidth}px`);
  if (!menu.classList.contains("aimed")) { void getComputedStyle(lens).transform; menu.classList.add("aimed"); } // it appears where it is, and only slides from one link to the next
}

function Header() {
  const home = useLocation().pathname === "/", bar = useRef<HTMLElement>(null);
  // Scrolling down puts the header away and scrolling up brings it back.
  useEffect(() => {
    let from = scrollY;
    const scrolled = () => {
      const by = scrollY - from, high = bar.current!.offsetHeight, paper = document.querySelector(".reading.pale")?.getBoundingClientRect();
      bar.current!.classList.toggle("pale", !!paper && paper.top < high / 2 && paper.bottom > high / 2); // what the header lies over
      if (Math.abs(by) < 6 && scrollY > 8) return;
      from = scrollY;
      // Further than a window at once is a jump, not scrolling. One back into the list, with its cards already under the header, keeps it away.
      const down = Math.abs(by) < innerHeight ? by > 0 : (document.querySelector(".all")?.getBoundingClientRect().top ?? 0) < -8;
      bar.current!.classList.toggle("down", down && scrollY > high);
      bar.current!.classList.toggle("off", scrollY > 8);
    };
    addEventListener("scroll", scrolled, { passive: true });
    return () => removeEventListener("scroll", scrolled);
  }, []);
  return (
    <nav ref={bar} className={home ? "bar on-home" : "bar"} aria-label="Site">
      <Leads className="me" to="/" preventScrollReset={home} aria-label={person.name}><span className="long">{person.name}</span><span className="short">{person.name.split(" ")[0]}</span></Leads>
      <div className="menu" onPointerOver={aim} onPointerLeave={(e) => e.currentTarget.classList.remove("aimed")}>
        <span className="lens" aria-hidden="true" />
        <Leads to="/#projects" title="Projects">Projects</Leads>
        <Leads to="/how-i-work" title="How I work" prefetch="intent">How I work</Leads>
        <Leads to="/stack" title="Stack" prefetch="intent">Stack</Leads>
        <a href={person.github} {...newTab}>GitHub</a>
        <EmailMe className="button cta" done="Copied" />
      </div>
    </nav>
  );
}

/**
 * The header glass bends what lies behind it at its rim, as the drop on the front page does. A flood blurred at the
 * glass's edges is a slope; lit from the side and from above, it gives how far to shift each point across and down.
 * Made in the filter, so it fits any size and needs no image. Safari and Firefox can't bend a backdrop: site.css gives them plain glass.
 */
const Bend = () => (
  <svg className="defs" aria-hidden="true" focusable="false">
    <filter id="bend" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feFlood floodColor="#fff" result="fill" />
      <feGaussianBlur in="fill" stdDeviation="6" result="slope" />
      <feDiffuseLighting in="slope" surfaceScale="5" diffuseConstant="1" lightingColor="#f00" result="across"><feDistantLight azimuth="0" elevation="30" /></feDiffuseLighting>
      <feDiffuseLighting in="slope" surfaceScale="5" diffuseConstant="1" lightingColor="#0f0" result="down"><feDistantLight azimuth="90" elevation="30" /></feDiffuseLighting>
      <feComposite in="across" in2="down" operator="arithmetic" k2="1" k3="1" result="map" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="soft" />
      <feDisplacementMap in="soft" in2="map" scale="-50" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
);

export default function App() {
  const here = useLocation().pathname, first = useRef(true);
  // The link that opened a page goes away with the one it was on. Keyboards and screen readers go on from the top of the new one.
  useEffect(() => {
    if (!first.current && document.activeElement === document.body) document.getElementById("main")?.focus({ preventScroll: true });
    first.current = false;
  }, [here]);
  return (
    <Passages>
      <a className="skip" href="#main">Skip to the content</a>
      <Header />
      <Bend />
      <Outlet />
    </Passages>
  );
}

export const ErrorBoundary = () => (
  <main id="main" className="plain"><h1>Something went wrong</h1><p className="lost"><a href="/">Go to the front page</a></p></main>
);
