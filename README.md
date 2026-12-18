# Portfolio

My portfolio site: six projects, what I'm building next, how I work and what I work with.

**[See it live](https://portfolio.mosalah-77.workers.dev)**

React, TypeScript and React Router, built to static HTML and served by a Cloudflare Worker with static assets. Plain CSS, self-hosted fonts, and a WebGL shader of its own for the glass. In Chrome and Edge the header's glass also bends what lies behind it, through an SVG filter. No animation or 3D library.

## How it was made

I chose the goal, the copy rules and the look, and built the site with AI coding tools. I reviewed each round in the browser and sent back what didn't work. `DESIGN.md` records the choices.

## Run it

Needs Node.js 22.22 and npm 11.10 or newer.

```sh
npm ci
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Writes every page as HTML into `build/client`, then the security headers |
| `npm test` | Checks the built pages: links, titles, labels on made-up companies, text that shows before JavaScript runs, the inline scripts, and the security headers |
| `npm run typecheck` | Checks the types |
| `npm run preview` | Serves the build the way Cloudflare will |

## Add a project

A project is one file. Its stop on the front page, its pictures on the opening wall, its page and its card in the list all come from it.

1. Take a landscape screenshot of the project at double pixel density, 2400 pixels wide or more, and run `npm run picture -- screenshot.png my-project-home`. It saves the two sizes the site needs and prints a line to paste. This needs `cwebp` (`brew install webp`).
2. Copy a file in `app/projects/`, such as `crm.ts`, and fill it in. `types.ts` explains each field.
3. Optional: show how it is made on the opening wall. Write up to three excerpts (code, data, a workflow) in `scripts/wall.mjs`, run `npm run wall -- name`, and put the names under `workings` in the project's file. Without them the wall shows its screenshots.
4. Optional: give it something to try under "How it works". The ones there now are in `app/figures/index.tsx`. Without one the page shows the three steps.
5. Add it to the list in `app/projects/index.ts`. The order there is the order on the site.
6. Run `npm run light -- my-project`, with the project's address on the site. It draws a still of the light in its room, which shows until the moving light is ready. This needs Google Chrome and `cwebp`.
7. Run `npm run build && npm test`. The tests check that its pictures exist and its words can be read on its colour.

A new typeface also needs its file in `public/fonts` and one line at the top of `app/site.css`.

A project that is still being built goes in `building` in `app/site.ts`, with its drawing in `app/pages/building.tsx`, and shows under "Building now" on the front page. It moves to `app/projects/` once it has a page of its own.

## Where things are

| File | What it holds |
| --- | --- |
| `app/projects/` | One file for each project |
| `app/site.ts` | Everything else the site says, and the Stack list |
| `app/lens.ts` | The shader that draws the drop of glass, the drum of screens and the rooms |
| `app/layers.ts` | The same scene out of page elements, for computers that can't keep the shader up |
| `app/flight.ts` | The front page's movement: scroll, pointer and opening |
| `app/passage.tsx` | How a project opens from its picture, its card or a link, and how it closes again |
| `app/figures/` | What you can try under "How it works" on each project's page |
| `scripts/wall.mjs` | Draws the pictures on the opening wall |
| `scripts/light.mjs` | Draws the stills of the light in each project's room |
| `app/pages/` | The pages |
| `app/root.tsx` | The header, and the filter that bends its glass |
| `app/site.css` | The look |

## Security

The site has no forms, cookies or tracking. Its only server code is `worker.js`, which sends the files in `/media/` in the byte ranges a browser asks for, so the videos can seek. After each build, `scripts/finish-build.mjs` hashes every inline script into a Content Security Policy, so the browser runs only this site's own code and loads nothing from other sites. The header's bending glass is made inside the filter, with no image, so the policy still allows images from this site only. The other headers live in `headers.txt`.

`wrangler deploy` builds and tests first, so a build without its headers can't ship. `.npmrc` blocks install scripts, pins exact versions and skips any release under seven days old.

## Credits

Figtree, Jost, Redaction, Bodoni Moda, Hanken Grotesk, Work Sans and JetBrains Mono are under the SIL Open Font License. Tool icons on the Stack page are from Simple Icons (CC0), and the VS Code mark is from Microsoft's Codicons (CC BY 4.0); each logo belongs to its owner. Room photographs are by Spacejoy and Ali Moradi on Unsplash, used as reference images. FixCity began as a six-person team project; the team is credited in [its README](https://github.com/mosalah-77/FixCity).
