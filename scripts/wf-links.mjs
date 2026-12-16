// Every link of the wireframes leads somewhere (docs/wireframes.md, Checks): read in the build, each page under /wf/,
// each <a href> and each film's director link. A page of the wireframes must exist; a #section must be an id of the
// page it points to; ?group= a group that page filters; ?<field>= an option of that page's form. mailto:, tel: and
// outside addresses are not followed. (The site never links to /wf/: npm run rules, wf-link.)
//
//   npm run wf-links          builds when dist/ is behind; exits 1 on a link to nowhere
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { DIST, buildIfStale, stat, fail } from "./lib/site.mjs";
import { map } from "./lib/wf.mjs";

const m = map();
if (!m) {
  console.log("No wireframes here (src/data/wf/site.json).");
  process.exit(0);
}
buildIfStale({ env: { OP_RULES: "warn" } });
const base = path.join(DIST, "wf");
if (!stat(base)?.isDirectory()) fail("No dist/wf/: the build made no wireframe (is this the live site's build?).");

const pages = new Map(); // "/wf/about/" -> html
for (const f of readdirSync(base, { recursive: true }).map(String)) {
  if (!f.endsWith("index.html")) continue;
  const route = `/wf/${f.replace(/index\.html$/, "")}`.replace(/\/+$/, "/");
  pages.set(route, readFileSync(path.join(base, f), "utf8"));
}
const key = (p) => (p.endsWith("/") ? p : `${p}/`);
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((x) => x[1]));
const groups = (html) => new Set([...html.matchAll(/data-wf-group="([^"]+)"/g)].flatMap((x) => x[1].split(/\s+/)));
const choices = (html) => new Set([...html.matchAll(/<input[^>]*type="radio"[^>]*>/g)].map((x) => `${/name="([^"]+)"/.exec(x[0])?.[1]}=${/value="([^"]+)"/.exec(x[0])?.[1]}`));

const broken = [];
let links = 0;
for (const [route, html] of pages) {
  const hrefs = [
    ...[...html.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map((x) => x[1]),
    // where a form's button leads once it is sent (its confirmation)
    ...[...html.matchAll(/data-wf-to="([^"]*)"/g)].map((x) => x[1]),
    ...[...html.matchAll(/data-wf-play="([^"]*)"/g)].map((x) => {
      try {
        return JSON.parse(x[1].replace(/&quot;/g, '"').replace(/&amp;/g, "&")).byTo ?? null;
      } catch {
        return null;
      }
    }).filter(Boolean),
  ];
  for (const raw of hrefs) {
    const href = raw.replace(/&amp;/g, "&");
    if (/^(mailto:|tel:|https?:)/.test(href)) continue;
    links += 1;
    const url = new URL(href, `http://x${route}`);
    if (!url.pathname.startsWith("/wf")) {
      broken.push(`${route}: ${href} leads out of the wireframes`);
      continue;
    }
    const target = pages.get(key(url.pathname));
    if (target === undefined) {
      broken.push(`${route}: ${href}, no such page`);
      continue;
    }
    const hash = decodeURIComponent(url.hash.slice(1));
    if (hash && !ids(target).has(hash)) broken.push(`${route}: ${href}, no section #${hash} there`);
    for (const [name, value] of url.searchParams) {
      if (name === "group") {
        if (!groups(target).has(value)) broken.push(`${route}: ${href}, that page has no group « ${value} »`);
      } else if (!choices(target).has(`${name}=${value}`)) broken.push(`${route}: ${href}, that page's form has no « ${name} » to pick « ${value} »`);
    }
  }
}
if (broken.length) {
  console.error(`WF-LINKS: ${broken.length} of ${links} links lead nowhere:`);
  for (const b of [...new Set(broken)].slice(0, 80)) console.error(`  ${b}`);
  process.exit(1);
}
console.log(`WF-LINKS: ${links} links on ${pages.size} pages, each to a page, a section, a group or a choice that exists.`);
