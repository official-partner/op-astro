// What each page gives search engines, checked on the built pages (Official Partner, Dec 4, 2026; OP's skill op-seo,
// from what SEO agencies' audits and crawls of our sites asked for).
//
//   npm run seo                 after npm run build: what is missing, new failures first; exits 1 when there is a new one
//   npm run seo -- --accept     writes the failures of today in review/data/seo-baseline.json (give each its why)
//   npm run seo -- --json       the result as JSON
//
// Every build runs it (integrations/op-system.mjs), so the SEO stays true at each change, not only at the launch: on a
// machine the build stops on a new failure, on Cloudflare it warns and writes the count in site.json.
//
// It reads the pages search engines see: every page of dist/ but the 404, the wireframes, the components page, the
// team's own pages (op.config.json systemPages) and a page marked noindex. Failures:
//
//   title          a title; not the same as another page's; the site's name spelled as SITE_NAME spells it
//   description    a description of 160 characters at most, not the same as another page's
//   share-image    an og:image
//   h1             one visible h1 (not inside a hidden element, a template or an aria-hidden layer)
//   alt            every visible <img> has an alt (alt="" says it decorates)
//   link           no link to "#" or to nothing, no outside address without https:// (read as a page of the site)
//   structured     structured data that parses; the home names the business (an Organization or one of its kinds,
//                  a MedicalClinic, a Restaurant…) or the person a portfolio is for
//
// Notes, said but never stopping a build: a title over 60 characters, a description under 120, an alt over 125
// characters, the same alt on several pictures of a page, the same link words going to two places, placeholder text
// (lorem ipsum, « [Placeholder] », « [to be confirmed] ») still on a page; on a site of several languages
// (docs/languages.md), a text not translated yet (an element whose lang is not its page's: what src/utils/i18n.ts pick()
// marks when a field has no twin in the page's language) and a word of src/data/words.json missing in a language.
//
// A failure the team accepts lives in review/data/seo-baseline.json with its reason: it is listed as known and never
// stops a build. The list only shrinks.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASELINE = "review/data/seo-baseline.json";
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
const RAW = /<(script|style|textarea)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;

const decode = (s) => String(s ?? "").replace(/&quot;|&#34;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+)))?(?=\\s|$)`, "i").exec(attrs);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? "") : null;
};
const words = (s) => s.replace(/\s+/g, " ").trim();

/** One built page read: its head, its h1s, its pictures, its links, its structured data. */
export function readPage(html) {
  const head = {
    title: words(decode((/<title[^>]*>([^<]*)<\/title>/i.exec(html) || [])[1] || "")),
    description: null, image: "", robots: "",
  };
  for (const m of html.matchAll(/<meta\b([^>]*)>/gi)) {
    const name = attr(m[1], "name"), prop = attr(m[1], "property"), content = attr(m[1], "content") ?? "";
    if (name === "description") head.description = words(content);
    if (name === "robots") head.robots = content;
    if (prop === "og:image") head.image = content;
  }
  const data = [];
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (attr(m[1], "type") !== "application/ld+json") continue;
    try { data.push(JSON.parse(m[2])); } catch { data.push(null); }
  }
  const h1 = [], imgs = [], links = [];
  // the page's language, and the visible elements written in another one, a language link aside (docs/languages.md)
  const pageLang = ((/<html\b([^>]*)>/i.exec(html) || [])[1] || "").match(/\slang="([^"]+)"/i)?.[1]?.split("-")[0].toLowerCase() || "";
  const foreign = [];
  const stack = [];   // { tag, hidden }
  const open = [];    // the links being read: { href, label, text }
  const body = html.replace(/<!--[\s\S]*?-->/g, "").replace(RAW, (m, t) => `<${t}></${t}>`);
  let last = 0;
  for (const m of body.matchAll(TAG)) {
    const text = body.slice(last, m.index);
    last = m.index + m[0].length;
    if (open.length && text.trim()) for (const a of open) a.text += ` ${decode(text)}`;
    const [, close, rawTag, attrs, self] = m;
    const tag = rawTag.toLowerCase();
    const above = stack.length ? stack[stack.length - 1].hidden : false;
    if (close) {
      const at = stack.map((s) => s.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      if (tag === "a" && open.length) links.push(open.pop());
      continue;
    }
    const hidden = above || tag === "template" || attr(attrs, "hidden") !== null || attr(attrs, "inert") !== null
      || attr(attrs, "aria-hidden") === "true" || /display\s*:\s*none/i.test(attr(attrs, "style") || "");
    if (tag === "h1" && !hidden) h1.push(true);
    const lang = (attr(attrs, "lang") || "").split("-")[0].toLowerCase();
    if (pageLang && lang && lang !== pageLang && tag !== "html" && !hidden && attr(attrs, "hreflang") === null) foreign.push(lang);
    if (tag === "img" && !hidden) {
      const alt = attr(attrs, "alt");
      imgs.push({ src: attr(attrs, "src") || "", alt });
      if (open.length && alt) for (const a of open) a.text += ` ${alt}`;
    }
    if (tag === "a") {
      const a = { href: (attr(attrs, "href") ?? "").trim(), label: attr(attrs, "aria-label") || "", text: "", hidden };
      if (self) links.push(a); else open.push(a);
    }
    if (!VOID.has(tag) && !self) stack.push({ tag, hidden });
  }
  // text still to come: lorem ipsum, a bracketed placeholder (« [Placeholder] », « [Date to be confirmed] »)
  const plain = body.replace(/<[^>]*>/g, " ");
  const placeholder = (/\blorem ipsum\b|\[(?:placeholder|to be confirmed|date to be confirmed|tbc)[^\]]*\]/i.exec(plain) || [""])[0];
  return { head, data, h1: h1.length, imgs, placeholder, foreign: foreign.length, links: links.filter((a) => !a.hidden).map((a) => ({ href: a.href, name: words(a.label || a.text) })) };
}

const htmlFiles = (dir, base = dir) => readdirSync(dir).flatMap((f) => {
  const p = path.join(dir, f);
  return statSync(p).isDirectory() ? htmlFiles(p, base) : f.endsWith(".html") ? [path.relative(base, p).split(path.sep).join("/")] : [];
});

/** The pages of `dir` checked; `siteName` as the titles carry it, `system` the routes of the team's own pages. */
export function checkSeo(root, { dir = path.join(root, "dist"), siteName = "", system = [] } = {}) {
  const failures = [];
  const notes = [];
  const fail = (rule, page, detail) => failures.push({ rule, page, detail, key: [rule, page, detail].filter(Boolean).join(" | ") });
  const note = (rule, page, detail) => notes.push({ rule, page, detail });
  const own = (route) => /^wf(\/|$)/.test(route) || /(^|\/)(composantes|components|example-components)$/.test(route)
    || system.some((g) => new RegExp(`^${String(g).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`).test(route));
  const titles = new Map(), descriptions = new Map();
  let pages = 0;
  if (!existsSync(dir)) return { pages, failures, notes, fresh: failures, known: [], gone: [] };
  for (const file of htmlFiles(dir)) {
    const route = file.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "");
    if (route === "404" || own(route)) continue;
    const page = readPage(readFileSync(path.join(dir, file), "utf8"));
    if (/noindex/i.test(page.head.robots)) continue;
    pages += 1;
    const at = `/${route}`;
    const { title, description, image } = page.head;
    if (!title) fail("title", at, "no title");
    else {
      titles.set(title, [...(titles.get(title) || []), at]);
      if (siteName && title.toLowerCase().includes(siteName.toLowerCase()) && !title.includes(siteName))
        fail("title", at, `the site's name spelled another way than « ${siteName} »`);
      if (title.length > 60) note("title", at, `${title.length} characters, over 60`);
    }
    if (!description) fail("description", at, "no description");
    else {
      descriptions.set(description, [...(descriptions.get(description) || []), at]);
      if (description.length > 160) fail("description", at, `${description.length} characters, over 160`);
      else if (description.length < 120) note("description", at, `${description.length} characters, under 120`);
    }
    if (!image) fail("share-image", at, "no og:image");
    if (page.h1 !== 1) fail("h1", at, `${page.h1} visible h1`);
    const bare = page.imgs.filter((i) => i.alt === null);
    if (bare.length) fail("alt", at, `${bare.length} picture${bare.length > 1 ? "s" : ""} without alt: ${bare.slice(0, 3).map((i) => i.src.split("/").pop()).join(", ")}`);
    const long = page.imgs.filter((i) => (i.alt || "").length > 125);
    if (long.length) note("alt", at, `${long.length} alt${long.length > 1 ? "s" : ""} over 125 characters`);
    const alts = new Map();
    for (const i of page.imgs) if (i.alt) alts.set(i.alt, (alts.get(i.alt) || 0) + 1);
    const twice = [...alts].filter(([, n]) => n > 1);
    if (twice.length) note("alt", at, `the same alt on several pictures: « ${twice[0][0].slice(0, 60)} »`);
    const dead = page.links.filter((a) => a.href === "" || a.href === "#");
    if (dead.length) fail("link", at, `${dead.length} link${dead.length > 1 ? "s" : ""} to # or to nothing: ${dead.slice(0, 3).map((a) => `« ${a.name || "no words"} »`).join(", ")}`);
    const bare2 = page.links.filter((a) => /^(www\.|[a-z0-9-]+\.(com|ca|org|net|io|co|fr|us|uk)(\/|$))/i.test(a.href));
    if (bare2.length) fail("link", at, `an outside address without https://: ${bare2[0].href}`);
    const byWords = new Map();
    for (const a of page.links) if (a.name && a.href && !a.href.startsWith("#")) {
      const k = a.name.toLowerCase();
      byWords.set(k, new Set([...(byWords.get(k) || []), a.href.replace(/\/+$/, "")]));
    }
    const same = [...byWords].filter(([, h]) => h.size > 1).map(([w]) => w);
    if (same.length) note("link", at, `the same words go to two places: ${same.slice(0, 3).map((w) => `« ${w} »`).join(", ")}`);
    if (page.data.some((d) => d === null)) fail("structured", at, "structured data that does not parse");
    if (page.placeholder) note("content", at, `placeholder text on the page (${page.placeholder}): to replace before the launch`);
    if (page.foreign) note("language", at, `${page.foreign} text${page.foreign > 1 ? "s" : ""} not translated yet, shown in the site's own language`);
    if (route === "") {
      // the business or the person the site is for: an Organization or any of its kinds (a MedicalClinic, a
      // Restaurant, a LocalBusiness…), or a Person for a portfolio; anything but the page's own kinds
      const PAGE_KINDS = /^(WebSite|WebPage|BreadcrumbList|ItemList|ListItem|FAQPage|Question|Answer|Article|BlogPosting|VideoObject|ImageObject|SearchAction)$/;
      const things = page.data.flatMap((d) => (d ? [d, ...(d["@graph"] || [])] : []));
      if (!things.some((d) => [d["@type"]].flat().some((t) => t && !PAGE_KINDS.test(String(t))) && d.name))
        fail("structured", at, "the home names no business or person (an Organization, one of its kinds, or a Person)");
    }
  }
  // the site's shared words (src/data/words.json, docs/languages.md): each word of the site's own language in every other
  try {
    const sets = Object.entries(JSON.parse(readFileSync(path.join(root, "src/data/words.json"), "utf8")));
    if (sets.length > 1) {
      const [, first] = sets[0];
      for (const [code, set] of sets.slice(1)) {
        const missing = Object.keys(first).filter((k) => !String(set?.[k] ?? "").trim());
        if (missing.length) note("language", "src/data/words.json", `${missing.length} word${missing.length > 1 ? "s" : ""} not in « ${code} » yet: ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? ", …" : ""}`);
      }
    }
  } catch { /* no words file, or one that does not read: nothing to say here */ }
  for (const [what, seen] of [["title", titles], ["description", descriptions]])
    for (const [, where] of seen) if (where.length > 1)
      for (const at of where) fail(what, at, `the same ${what} as ${where.filter((w) => w !== at).slice(0, 2).join(", ")}${where.length > 3 ? ", …" : ""}`);
  let accepted = [];
  try { accepted = JSON.parse(readFileSync(path.join(root, BASELINE), "utf8")).accepted ?? []; } catch {}
  const keys = new Set(accepted.map((a) => a.key));
  const now = new Set(failures.map((f) => f.key));
  return {
    pages, failures, notes,
    fresh: failures.filter((f) => !keys.has(f.key)),
    known: failures.filter((f) => keys.has(f.key)),
    gone: accepted.filter((a) => !now.has(a.key)),
  };
}

/* ------------------------------------------------------------------ the command */
const main = () => {
  const args = process.argv.slice(2);
  const root = path.resolve(process.env.OP_SITE || path.join(HERE, ".."));
  const conf = (() => { try { return JSON.parse(readFileSync(path.join(root, "op.config.json"), "utf8")); } catch { return {}; } })();
  const consts = (() => { try { return readFileSync(path.join(root, "src/consts.ts"), "utf8"); } catch { return ""; } })();
  const siteName = (/SITE_NAME\s*=\s*["'`]([^"'`]+)["'`]/.exec(consts) || [])[1] || conf.name || "";
  if (!existsSync(path.join(root, "dist"))) {
    console.log("No dist/ yet: npm run build first (it runs this check itself).");
    process.exit(1);
  }
  const result = checkSeo(root, { siteName, system: conf.systemPages || [] });
  if (args.includes("--accept")) {
    let before = [];
    try { before = JSON.parse(readFileSync(path.join(root, BASELINE), "utf8")).accepted ?? []; } catch {}
    const why = new Map(before.map((a) => [a.key, a]));
    const today = new Date().toLocaleDateString("en-CA");
    const accepted = result.failures.map((f) => why.get(f.key) ?? { key: f.key, why: "", date: today });
    mkdirSync(path.dirname(path.join(root, BASELINE)), { recursive: true });
    writeFileSync(path.join(root, BASELINE), `${JSON.stringify({ note: "Failures of npm run seo the team accepts, each with its reason and its date. The list only shrinks: a build stops on a failure that is not here.", accepted }, null, 2)}\n`);
    console.log(`${BASELINE}: ${accepted.length} accepted (${accepted.filter((a) => !a.why).length} without a reason: write each one's why).`);
    return;
  }
  if (args.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.fresh.length ? 1 : 0);
  }
  if (result.notes.length) {
    console.log(`Notes (${result.notes.length}), never stopping a build:`);
    for (const n of result.notes) console.log(`  ${n.rule.padEnd(12)} ${n.page}  ${n.detail}`);
  }
  if (result.known.length) console.log(`\nKnown, accepted in ${BASELINE}: ${result.known.length}`);
  if (result.gone.length) console.log(`\n${result.gone.length} accepted failure${result.gone.length === 1 ? " is" : "s are"} fixed: take ${result.gone.length === 1 ? "it" : "them"} out with npm run seo -- --accept.`);
  console.log(`\nSEO: ${result.pages} pages, ${result.fresh.length} failure${result.fresh.length === 1 ? "" : "s"}${result.known.length ? `, ${result.known.length} known` : ""}`);
  for (const f of result.fresh) console.log(`  ${f.rule.padEnd(12)} ${f.page}  ${f.detail}`);
  process.exit(result.fresh.length ? 1 : 0);
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
