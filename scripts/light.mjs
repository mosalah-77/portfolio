// Draws the light in each project's room as a still, for its page to start with: the page looks the same from the first moment, however it was opened. Usage: npm run light -- [slug ...]
// It is drawn by the site's own shader, from the project's picture. Run it after changing a project's picture or its `ground`.
// Needs Google Chrome and cwebp (brew install webp).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { projects } from "../app/projects/index.ts";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const lens = stripTypeScriptTypes(readFileSync("app/lens.ts", "utf8")), wanted = process.argv.slice(2), dir = mkdtempSync(join(tmpdir(), "light-"));

/** Where the picture stands on the page, as site.css places it: beside the words, or above them in a narrow window. */
const place = (i, ratio, wide) => {
  if (wide < 1) { const half = Math.min(wide * 0.91, 0.4 * ratio) / 2; return [wide * 0.045 + half, 0.31, -half, half / ratio]; }
  const half = Math.min(wide * 0.57, 0.66 * ratio) / 2, edge = wide * 0.04;
  return [i % 2 ? wide - edge - half : edge + half, 0.504, -half, half / ratio];
};

for (const [i, p] of projects.entries()) {
  if (wanted.length && !wanted.includes(p.slug)) continue;
  for (const [tail, W, H] of [["", 640, 360], ["-tall", 320, 680]]) {
    const picture = readFileSync(`public/img/${p.picture.name}-small.webp`).toString("base64"), html = join(dir, "page.html"), png = join(dir, "light.png"), name = `light-${p.slug}${tail}`;
    const view = { from: 1, to: 1, open: 0, orbit: [1, 0.5, 0.3], drop: [0, 0, 0.0001], spin: 0, pointer: [0, 0], arrive: 0, speed: 0, rects: [place(i, p.picture.width / p.picture.height, W / H)], glass: [[0, 0, 0, 0]] };
    writeFileSync(html, `<!doctype html><style>*{margin:0}canvas{display:block}</style><canvas style="width:${W}px;height:${H}px"></canvas><script type="module">${lens}
const image = new Image(); image.src = "data:image/webp;base64,${picture}"; await image.decode();
const l = await makeLens(document.querySelector("canvas"), { grounds: ["${p.look.ground}"], room: "#0c0d0f" }, "light", ["NEXT"]);
l.size(${W}, ${H}, ${H}, 1); l.picture(0, await createImageBitmap(image)); l.draw({ ...${JSON.stringify(view)}, time: START }, true);
</script>`);
    execFileSync(CHROME, ["--headless=new", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--hide-scrollbars", "--force-device-scale-factor=1", `--window-size=${W},${H}`, "--virtual-time-budget=4000", `--user-data-dir=${join(dir, "chrome")}`, `--screenshot=${png}`, `file://${html}`], { stdio: "ignore" });
    execFileSync("cwebp", ["-quiet", "-q", "82", "-m", "6", "-sharp_yuv", png, "-o", `public/img/${name}.webp`]);
    console.log(name);
  }
}
rmSync(dir, { recursive: true, force: true });
