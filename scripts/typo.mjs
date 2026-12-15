// The words of the built pages set by the rules of their language (OP's skill op-typo; Dec 15, 2026).
//
//   npm run typo                after npm run build: each text a page shows that is not set; exits 1 when there is a new one
//   npm run typo -- --accept    writes the failures of today in review/data/typo-baseline.json (give each its why)
//   npm run typo -- --json      the result as JSON
//
// The client's words (Sanity, the files of src/data/ and src/content/ the model names) come set by the build itself
// (src/cms/typeset.mjs, through src/utils/cms.ts): no script in the visitor's browser, nothing to check there. What
// this check finds is what was typed in the code: a component's label, a page's words written in its .astro file,
// src/data/words.json. Fix it where it is typed, with the character itself (a no-break space, ’, …); an element whose
// words must stay as typed (a code sample, a brand's own spelling) says so with data-typo="off".
//
// Every build runs it (integrations/op-system.mjs), as the SEO check: on a machine the build stops on a new failure, on
// Cloudflare it warns and writes the count in site.json. OP_TYPO=warn builds anyway, OP_TYPO=off skips it.
//
// It reads every page of dist/ but the wireframes, the components page and the team's own pages (op.config.json
// systemPages), each text in its language (the page's lang, or an element's). A failure: a text the rules would set
// otherwise, shown as it is and as it would be (~ a no-break space, ^ a thin one). A note, never stopping a build: an
// em dash (OP's copy has none: a comma, a colon or parentheses, the words kept).
//
// A failure the team accepts lives in review/data/typo-baseline.json with its reason. The list only shrinks.
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { norm, typeset } from "../src/cms/typeset.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BASELINE = "review/data/typo-baseline.json";
const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
// what is never words to set: code, a script, a style, a drawing, a form's own value
const RAW = /<(script|style|textarea|svg|pre|code|kbd|samp|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const TAG = /<(\/?)([a-zA-Z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*?)(\/?)>/g;

const decode = (s) =>
  String(s ?? "")
    .replace(/&nbsp;|&#160;|&#xa0;/gi, " ")
    .replace(/&quot;|&#34;/g, '"')
    .replace(/&#39;|&apos;|&#x27;/gi, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&amp;/g, "&");
const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+)))?(?=\\s|$)`, "i").exec(attrs);
  return m ? decode(m[1] ?? m[2] ?? m[3] ?? "") : null;
};
const show = (s) => s.replace(/\s*\n\s*/g, " ").replaceAll(" ", "~").replaceAll(" ", "^");

/** Where `before` and `set` first differ, a few words around it, as it is and as it would be. */
function excerpt(before, set) {
  let i = 0;
  while (i < before.length && before[i] === set[i]) i++;
  let j = 0;
  while (j < before.length - i && before[before.length - 1 - j] === set[set.length - 1 - j]) j++;
  const from = Math.max(0, before.lastIndexOf(" ", Math.max(0, i - 18)));
  const was = before.slice(from, Math.min(before.length, before.length - j + 18)).trim();
  const is = set.slice(from, Math.min(set.length, set.length - j + 18)).trim();
  return `« ${show(was)} » → « ${show(is)} »`;
}

/** One built page's texts, each with its locale: [{ text, locale }]. */
export function pageTexts(html) {
  const pageLang = ((/<html\b([^>]*)>/i.exec(html) || [])[1] || "").match(/\slang="([^"]+)"/i)?.[1] || "";
  const body = (/<body\b[^>]*>([\s\S]*)<\/body>/i.exec(html) || [, html])[1]
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(RAW, (m, t) => `<${t}></${t}>`);
  const stack = []; // { tag, lang, off }
  const out = [];
  let last = 0;
  const push = (text) => {
    const top = stack[stack.length - 1];
    if (top?.off || !text.trim()) return;
    // the HTML's own line breaks and indents are one space, as the browser shows them
    out.push({ text: decode(text).replace(/[ \t\n\r]+/g, " "), locale: top?.lang || pageLang });
  };
  for (const m of body.matchAll(TAG)) {
    push(body.slice(last, m.index));
    last = m.index + m[0].length;
    const [, close, rawTag, attrs, self] = m;
    const tag = rawTag.toLowerCase();
    if (close) {
      const at = stack.map((s) => s.tag).lastIndexOf(tag);
      if (at >= 0) stack.length = at;
      continue;
    }
    if (VOID.has(tag) || self) continue;
    const top = stack[stack.length - 1];
    stack.push({
      tag,
      lang: attr(attrs, "lang") || top?.lang || pageLang,
      off: Boolean(top?.off) || attr(attrs, "data-typo") === "off" || attr(attrs, "translate") === "no" || tag === "template",
    });
  }
  push(body.slice(last));
  return out;
}

const htmlFiles = (dir, base = dir) =>
  readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? htmlFiles(p, base) : f.endsWith(".html") ? [path.relative(base, p).split(path.sep).join("/")] : [];
  });

/** The pages of `dir` checked; `system` the routes of the team's own pages. */
export function checkTypo(root, { dir = path.join(root, "dist"), system = [] } = {}) {
  const failures = [];
  const notes = [];
  const own = (route) =>
    /^wf(\/|$)/.test(route) ||
    /(^|\/)(composantes|components|example-components|styles)$/.test(route) ||
    system.some((g) => new RegExp(`^${String(g).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`).test(route));
  let pages = 0;
  if (!existsSync(dir)) return { pages, failures, notes, fresh: failures, known: [], gone: [] };
  for (const file of htmlFiles(dir)) {
    const route = file.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "");
    if (own(route)) continue;
    pages += 1;
    const at = `/${route}`;
    const seen = new Set();
    for (const { text, locale } of pageTexts(readFileSync(path.join(dir, file), "utf8"))) {
      if (!norm(locale)) continue;
      const set = typeset(text, locale);
      if (set !== text) {
        const detail = excerpt(text, set);
        if (!seen.has(detail)) {
          seen.add(detail);
          failures.push({ rule: "typo", page: at, detail, key: ["typo", at, detail].join(" | ") });
        }
      }
      if (text.includes("—")) notes.push({ rule: "em-dash", page: at, detail: `« ${show(text.trim()).slice(0, 80)} »` });
    }
  }
  let accepted = [];
  try {
    accepted = JSON.parse(readFileSync(path.join(root, BASELINE), "utf8")).accepted ?? [];
  } catch {}
  const keys = new Set(accepted.map((a) => a.key));
  const now = new Set(failures.map((f) => f.key));
  return {
    pages,
    failures,
    notes,
    fresh: failures.filter((f) => !keys.has(f.key)),
    known: failures.filter((f) => keys.has(f.key)),
    gone: accepted.filter((a) => !now.has(a.key)),
  };
}

/* ------------------------------------------------------------------ the command */
const main = () => {
  const args = process.argv.slice(2);
  const root = path.resolve(process.env.OP_SITE || path.join(HERE, ".."));
  const conf = (() => {
    try {
      return JSON.parse(readFileSync(path.join(root, "op.config.json"), "utf8"));
    } catch {
      return {};
    }
  })();
  if (!existsSync(path.join(root, "dist"))) {
    console.log("No dist/ yet: npm run build first (it runs this check itself).");
    process.exit(1);
  }
  const result = checkTypo(root, { system: conf.systemPages || [] });
  if (args.includes("--accept")) {
    let before = [];
    try {
      before = JSON.parse(readFileSync(path.join(root, BASELINE), "utf8")).accepted ?? [];
    } catch {}
    const why = new Map(before.map((a) => [a.key, a]));
    const today = new Date().toLocaleDateString("en-CA");
    const accepted = result.failures.map((f) => why.get(f.key) ?? { key: f.key, why: "", date: today });
    mkdirSync(path.dirname(path.join(root, BASELINE)), { recursive: true });
    writeFileSync(
      path.join(root, BASELINE),
      `${JSON.stringify({ note: "Failures of npm run typo the team accepts, each with its reason and its date. The list only shrinks: a build stops on a failure that is not here.", accepted }, null, 2)}\n`,
    );
    console.log(`${BASELINE}: ${accepted.length} accepted (${accepted.filter((a) => !a.why).length} without a reason: write each one's why).`);
    return;
  }
  if (args.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.fresh.length ? 1 : 0);
  }
  if (result.notes.length) {
    console.log(`Notes (${result.notes.length}), never stopping a build:`);
    for (const n of result.notes) console.log(`  ${n.rule.padEnd(8)} ${n.page}  ${n.detail}`);
  }
  if (result.known.length) console.log(`\nKnown, accepted in ${BASELINE}: ${result.known.length}`);
  if (result.gone.length)
    console.log(`\n${result.gone.length} accepted failure${result.gone.length === 1 ? " is" : "s are"} fixed: take ${result.gone.length === 1 ? "it" : "them"} out with npm run typo -- --accept.`);
  console.log(`\nTYPO: ${result.pages} pages, ${result.fresh.length} failure${result.fresh.length === 1 ? "" : "s"}${result.known.length ? `, ${result.known.length} known` : ""}`);
  for (const f of result.fresh) console.log(`  ${f.page}  ${f.detail}`);
  process.exit(result.fresh.length ? 1 : 0);
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
