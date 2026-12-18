// Reads the built HTML, so it checks what a visitor without JavaScript gets. Run `npm run build` first.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { projects } from "../app/projects/index.ts";

const at = (path) => new URL(`../${path}`, import.meta.url);
const pages = ["", ...projects.map((p) => p.slug), "how-i-work", "stack"];
const html = (p) => readFileSync(at(`build/client/${p ? `${p}/` : ""}index.html`), "utf8");
const plain = (s) => s.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replaceAll("&#x27;", "'").replaceAll("&quot;", '"').replaceAll("&amp;", "&");
const text = (p) => plain(html(p));

test("every page has its own title, one h1 and the contact links", () => {
  assert.equal(new Set(pages.map((p) => html(p).match(/<title>(.*?)<\/title>/)[1])).size, pages.length);
  for (const p of pages) {
    assert.equal(html(p).match(/<h1/g).length, 1, p);
    assert.match(html(p), /mailto:m\.elmorshedy635@gmail\.com/);
  }
});

test("every project is on the front page, has its own page, and leads on to the next", () => {
  assert.equal(new Set(projects.map((p) => p.slug)).size, projects.length);
  projects.forEach((p, i) => {
    assert.ok(html("").includes(`id="${p.slug}"`), `${p.slug} has a stop`);
    assert.ok(html("").includes(`href="/${p.slug}"`), `${p.slug} is linked`);
    const page = text(p.slug);
    assert.equal(plain(html(p.slug).match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1]).trim(), p.name);
    for (const s of [...p.steps, ...p.sections.map((s) => s.title)]) assert.ok(page.includes(s), `${p.slug}: ${s}`);
    for (const l of p.links) assert.ok(html(p.slug).includes(`href="${l.href}"`), `${p.slug}: ${l.label}`);
    assert.ok(html(p.slug).includes(`href="/${projects[(i + 1) % projects.length].slug}"`), `${p.slug} next`);
  });
});

test("every project's pictures, clips and link preview exist, and say what they show", () => {
  for (const p of projects) {
    for (const pic of [p.picture, ...(p.more ?? []), ...p.sections.flatMap((s) => s.pictures ?? [])]) {
      for (const file of [`${pic.name}.webp`, `${pic.name}-small.webp`]) assert.ok(existsSync(at(`public/img/${file}`)), `${p.slug}: ${file}`);
      assert.ok(pic.alt.length > 10, `${p.slug}: ${pic.name} needs alt text`);
    }
    for (const tail of ["", "-tall"]) assert.ok(existsSync(at(`public/img/light-${p.slug}${tail}.webp`)), `${p.slug}: no still of its light. Run npm run light -- ${p.slug}`);
    for (const name of p.workings ?? []) for (const file of [`${name}.webp`, `${name}-small.webp`]) assert.ok(existsSync(at(`public/img/${file}`)), `${p.slug}: ${file}. Run npm run wall`);
    for (const { clip } of p.sections) if (clip) assert.ok(existsSync(at(`public/media/${clip.file}.mp4`)) && existsSync(at(`public/img/${clip.poster}.webp`)), `${p.slug}: ${clip.file}`);
    if (p.card) assert.ok(existsSync(at(`public/og/${p.card}.png`)), `${p.slug}: card`);
  }
});

test("a project that won something says so on the front page and on its own page", () => {
  for (const p of projects.filter((p) => p.award)) for (const page of ["", p.slug]) assert.ok(text(page).includes(p.award.title), `${p.slug} on /${page}`);
});

test("every project's words can be read on its colour", () => {
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
  for (const { slug, look } of projects) {
    const [a, b] = [light(look.ground), light(look.ink)].sort((x, y) => y - x);
    assert.ok((a + 0.05) / (b + 0.05) >= 4.5, `${slug}: ${((a + 0.05) / (b + 0.05)).toFixed(2)} to 1`);
  }
});

test("links that leave the site open a new tab with noopener and noreferrer", () => {
  for (const p of pages) for (const tag of html(p).match(/<a [^>]*href="https?:[^>]*>/g)) assert.match(tag, /(?=.*target="_blank")(?=.*rel="noopener noreferrer")/, `${p}: ${tag}`);
});

test("the honeypot has no demo to open, and says it never left my machine", () => {
  assert.doesNotMatch(text("ssh-honeypot").split("Next project")[0], /live (site|demo)/i);
  assert.match(text("ssh-honeypot"), /only run on my own machine/);
});

test("made-up companies and people are labelled", () => {
  assert.match(text("samepage"), /companies in the demo are made up/i);
  assert.match(text("mattress-fitting-agent"), /not affiliated with the store/i);
  assert.match(text("crm-cleanup"), /its students are made up/i);
  assert.match(text("oriel-and-reed"), /made-up interior design studio/i);
  assert.match(text("fixcity"), /made-up data/i);
});

test("nothing readable is hidden before JavaScript runs", () => {
  for (const p of pages) assert.doesNotMatch(html(p), /<[^>]+style="[^"]*(opacity:0[;"]|visibility:hidden)/, p);
});

test("the security policy allows only this site's own code", () => {
  const headers = readFileSync(at("build/client/_headers"), "utf8"), csp = headers.match(/Content-Security-Policy: (.*)/)[1];
  assert.match(csp, /default-src 'none'/);
  for (const h of ["Strict-Transport-Security", "X-Content-Type-Options: nosniff", "X-Frame-Options: DENY"]) assert.ok(headers.includes(h), h);
  assert.match(csp, /frame-ancestors 'none'/);
  assert.doesNotMatch(csp, /script-src[^;]*unsafe|https?:|\*/);
  for (const p of pages) assert.doesNotMatch(html(p), /<(script|link|img)[^>]+(src|href)="(https?:)?\/\//, p);
});

test("every inline script parses, and the one that fixes capitals stays on this site", () => {
  for (const p of pages) for (const [, code] of html(p).matchAll(/<script>([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => new Function(code), p);
  const fix = html("").match(/<script>([^<]*toLowerCase[^<]*)<\/script>/)[1];
  for (const [from, to] of [["/FixCity", "/fixcity"], ["//Evil.example/x", "/evil.example/x"], ["/fixcity", null]]) {
    let went = null;
    const location = { href: `https://site.example${from}`, replace: (u) => { went = u; } };
    new Function("location", "matchMedia", "document", fix)(location, () => ({ matches: false }), {});
    assert.equal(went, to && `https://site.example${to}`, from);
  }
});

test("the front page becomes a plain list when its scripts fail, and stays as it is once they run", () => {
  const fix = html("").match(/<script>([^<]*toLowerCase[^<]*)<\/script>/)[1];
  const run = (started) => {
    const classes = new Set(), heard = [], timers = [];
    const document = { documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c) } }, querySelector: () => (started() ? null : {}) };
    const location = { href: "https://site.example/", replace() {} };
    new Function("location", "matchMedia", "document", "addEventListener", "setTimeout", fix)(location, () => ({ matches: true }), document, (type, fn) => heard.push([type, fn]), (fn) => timers.push(fn));
    return { classes, error: heard.find(([type]) => type === "error")[1], timer: timers[0] };
  };
  const failed = run(() => false);
  assert.ok(failed.classes.has("fly"));
  failed.error({ target: {} }); // an error of the page's own, not of a file
  assert.ok(failed.classes.has("fly"));
  failed.error({ target: { tagName: "SCRIPT" } });
  assert.ok(!failed.classes.has("fly"), "a script that fails to load");
  const slow = run(() => false);
  slow.timer();
  assert.ok(!slow.classes.has("fly"), "scripts that never come");
  const fine = run(() => true);
  fine.timer();
  fine.error({ target: { tagName: "SCRIPT" } });
  assert.ok(fine.classes.has("fly"), "the page has started");
});
