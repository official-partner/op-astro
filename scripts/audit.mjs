// Does this repository stand on its own? (Official Partner, Dec 8, 2026: the plan « OP bêta », the repos' audit.)
//
//   npm run build && npm run audit       each part ok, a note or a failure; exits 1 on a failure
//   npm run audit -- --json              the result as JSON
//   OP_SITE=../other-site npm run audit  another site's folder, with this copy of the script (its dist/ built first)
//
// A site OP builds must work without OP: someone who clones it, builds it and deploys it gets the whole site, and a
// Claude who opens it knows what it is made of. It reads the repository and its last build (dist/), never the network:
//
//   skill          .agents/skills/this-site/SKILL.md written for this site (not the starter's frame), and the link
//                  .claude/skills/this-site that Claude Code reads it through
//   standalone     README.md, LICENSE (Lumos's MIT notice), the build script, no .env committed, a Worker's name
//   pages          the 404, the sitemap, robots.txt
//   seo            npm run seo's failures (title, description, share image, one h1, alt, links, structured data)
//   languages      every page says its language; with two or more, every page links its other languages
//   media          every picture, video and file a page asks for is in dist/ or on an https host; none on OP's
//                  storage (a picture not committed yet: the site would lose it without OP)
//   forms          every form sends somewhere (an action), its fields named for a screen reader
//   accessibility  a <main>, a skip link, every button and link named, every frame titled
//   redirects      every redirect goes to a page; every address of the current site is a page or redirected
//   favicon        the icons and the share image there; the initial is a placeholder until the logo's mark
//
// It reads the pages people reach: every page of dist/ but the wireframes, the components page and the team's own
// pages (op.config.json systemPages).
import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { checkSeo } from "./seo.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(process.env.OP_SITE || path.join(HERE, ".."));
const DIST = path.join(ROOT, "dist");
const SKILL = ".agents/skills/this-site/SKILL.md";
const FRAME = /Replace every line in angle brackets|<The site's name>/;

const read = (file) => { try { return readFileSync(path.join(ROOT, file), "utf8"); } catch { return null; } };
const json = (file) => { try { return JSON.parse(read(file) ?? "null"); } catch { return null; } };
const there = (file) => existsSync(path.join(ROOT, file));
const attr = (attrs, name) => {
  const m = new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(attrs);
  return m ? (m[1] ?? m[2] ?? m[3]) : null;
};
const has = (attrs, name) => new RegExp(`(?:^|\\s)${name}(?:\\s*=|\\s|$)`, "i").test(attrs);
const text = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();
const htmlFiles = (dir, base = "") => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? (["_astro", "server"].includes(e.name) ? [] : htmlFiles(path.join(dir, e.name), `${base}${e.name}/`))
    : e.name.endsWith(".html") ? [`${base}${e.name}`] : []);

export function audit() {
  const parts = [];
  const part = (name) => {
    const p = { name, failures: [], notes: [], said: [] };
    parts.push(p);
    return Object.assign(p, {
      fail: (detail) => p.failures.push(detail),
      note: (detail) => p.notes.push(detail),
      ok: (detail) => p.said.push(detail),
    });
  };
  const conf = json("op.config.json") ?? {};
  const consts = read("src/consts.ts") ?? "";
  const siteName = (/SITE_NAME\s*=\s*["'`]([^"'`]+)/.exec(consts) || [])[1] || "";
  const locales = (() => {
    const m = /SITE_LOCALES[^=]*=\s*\[([^\]]*)\]/.exec(consts);
    return m ? [...m[1].matchAll(/["'`]([^"'`]+)["'`]/g)].map((x) => x[1]) : [];
  })();
  const system = conf.systemPages || [];
  const own = (route) => /^wf(\/|$)/.test(route) || /(^|\/)(composantes|components|example-components)$/.test(route)
    || system.some((g) => new RegExp(`^${String(g).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*")}$`).test(route));

  /* the site's own skill */
  const skill = part("skill");
  const said = read(SKILL);
  if (said === null) skill.fail(`no ${SKILL}: Claude would open the site knowing nothing of it`);
  else if (FRAME.test(said)) skill.fail(`${SKILL} is still the starter's frame: write it from this site`);
  else {
    const lines = said.split("\n").length;
    skill.ok(`${SKILL}, ${lines} lines`);
    if (lines > 160) skill.note(`${lines} lines: it is read before every request, one or two pages at most`);
    for (const file of [...said.matchAll(/`((?:src|public|scripts|system)\/[\w./[\]-]+\.\w+)`/g)].map((m) => m[1]))
      if (!file.includes("<") && !there(file)) skill.note(`it names ${file}, which is not in the repository`);
  }
  const link = path.join(ROOT, ".claude/skills/this-site");
  let linked = false;
  try { linked = lstatSync(link).isSymbolicLink() && existsSync(path.join(link, "SKILL.md")); } catch {}
  if (!linked) skill.note(".claude/skills/this-site is not a link to the skill: Claude Code will not load it by itself");

  /* what someone who clones it needs */
  const alone = part("standalone");
  if (!there("README.md")) alone.fail("no README.md");
  if (!there("LICENSE")) alone.fail("no LICENSE: Lumos for Astro's MIT notice must travel with the code");
  else if (!/Timothy Ricks/.test(read("LICENSE"))) alone.note("LICENSE does not carry Lumos's notice (© Timothy Ricks)");
  const pkg = json("package.json");
  if (!pkg?.scripts?.build) alone.fail("package.json has no build script");
  if (!there("package-lock.json")) alone.note("no package-lock.json: npm ci cannot install the same versions");
  const tracked = spawnSync("git", ["ls-files", ".env", ".env.*", ".dev.vars"], { cwd: ROOT, encoding: "utf8" }).stdout?.trim();
  if (tracked) alone.fail(`committed: ${tracked.split("\n").join(", ")} (a key the site needs lives in Cloudflare)`);
  const worker = /"name"\s*:\s*"([^"]+)"/.exec(read("wrangler.jsonc") ?? "");
  if (!worker) alone.note("wrangler.jsonc names no Worker");
  if (!alone.failures.length) alone.ok(`builds with ${pkg?.scripts?.build ?? "?"}${worker ? `, Worker « ${worker[1]} »` : ""}`);

  if (!existsSync(DIST)) {
    part("build").fail("no dist/: run npm run build first");
    return finish(parts);
  }

  /* the pages every site has */
  const pagesPart = part("pages");
  for (const [file, what] of [["404.html", "the 404"], ["sitemap-index.xml", "the sitemap"], ["robots.txt", "robots.txt"]])
    if (existsSync(path.join(DIST, file))) pagesPart.ok(what);
    else pagesPart.fail(`no ${what} (dist/${file})`);

  /* search engines */
  const seo = part("seo");
  const s = checkSeo(ROOT, { siteName, system });
  if (s.failures.length) for (const f of s.failures) seo.fail(`${f.rule} ${f.page}: ${f.detail}`);
  else seo.ok(`${s.pages} pages`);
  if (s.notes.length) seo.note(`${s.notes.length} note${s.notes.length === 1 ? "" : "s"} (npm run seo lists them)`);

  /* every page people reach */
  const files = htmlFiles(DIST).map((file) => ({ file, route: file.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "") }))
    .filter(({ route }) => !own(route));
  const lang = part("languages"), media = part("media"), forms = part("forms"), access = part("accessibility");
  const hosts = new Map();
  const counts = { files: 0, forms: 0, lone: 0 };
  const mediaHost = (() => { try { return new URL(conf.media).host; } catch { return ""; } })();
  for (const { file, route } of files) {
    const html = readFileSync(path.join(DIST, file), "utf8");
    const at = `/${route}`;
    const tongue = attr((/<html\b([^>]*)>/i.exec(html) || [])[1] || "", "lang");
    if (!tongue) lang.fail(`${at}: <html> says no language`);
    if (locales.length > 1 && route !== "404" && !/<link\b[^>]*hreflang=/i.test(html)) counts.lone += 1;

    // pictures, videos and files the page asks for
    const asked = [];
    for (const m of html.matchAll(/<(img|source|video|audio|track|link|script|a)\b([^>]*)>/gi)) {
      const tag = m[1].toLowerCase(), a = m[2];
      if (tag === "a") { const h = attr(a, "href"); if (h && /\.(pdf|zip|docx?|xlsx?|mp4|webm|mov)(\?|$)/i.test(h)) asked.push(h); continue; }
      if (tag === "link" && !/\b(icon|stylesheet|preload|apple-touch-icon|manifest)\b/i.test(attr(a, "rel") || "")) continue;
      for (const k of ["src", "poster", "href", "data-src"]) { const v = attr(a, k); if (v) asked.push(v); }
      for (const k of ["srcset", "data-srcset"]) { const v = attr(a, k); if (v) for (const c of v.split(",")) asked.push(c.trim().split(/\s+/)[0]); }
    }
    for (const raw of asked) {
      const url = raw.replace(/&amp;/g, "&");
      if (!url || /^(data:|blob:|#|mailto:|tel:|javascript:)/i.test(url)) continue;
      if (/^https?:\/\//i.test(url) || url.startsWith("//")) {
        let host = "";
        try { host = new URL(url, "https://x").host; } catch { continue; }
        hosts.set(host, (hosts.get(host) || 0) + 1);
        if (/^http:\/\//i.test(url)) media.fail(`${at}: ${url.slice(0, 80)} over http`);
        if (/\.supabase\.co$/.test(host)) media.fail(`${at}: ${url.split("/").pop().slice(0, 60)} is on OP's storage, not in the repository`);
        continue;
      }
      if (/^\/_image\?/.test(url)) continue; // made at request time by the Worker
      counts.files += 1;
      const clean = decodeURIComponent(url.split(/[?#]/)[0]);
      const target = clean.startsWith("/") ? path.join(DIST, clean) : path.join(DIST, path.dirname(file), clean);
      const st = statSync(target, { throwIfNoEntry: false });
      if (!st || (st.isDirectory() && !existsSync(path.join(target, "index.html"))))
        media.fail(`${at}: ${clean.slice(0, 80)} is not in dist/`);
    }

    // forms
    for (const m of html.matchAll(/<form\b([^>]*)>([\s\S]*?)<\/form>/gi)) {
      counts.forms += 1;
      const a = m[1], body = m[2];
      const to = attr(a, "action") || attr(a, "data-endpoint") || attr(a, "data-netlify") || "";
      if (!to || to === "#") forms.fail(`${at}: a form that sends nowhere (no action)`);
      for (const f of body.matchAll(/<(input|select|textarea)\b([^>]*)>/gi)) {
        const fa = f[2], type = (attr(fa, "type") || "").toLowerCase();
        if (["hidden", "submit", "button", "reset", "image"].includes(type)) continue;
        const id = attr(fa, "id");
        const named = attr(fa, "aria-label") || attr(fa, "aria-labelledby") || attr(fa, "title")
          || (id && new RegExp(`<label\\b[^>]*for=["']?${id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["'\\s>]`, "i").test(html))
          || (() => { const before = body.slice(0, f.index); return before.lastIndexOf("<label") > before.lastIndexOf("</label>"); })();
        if (!named) forms.fail(`${at}: a field without a label (${attr(fa, "name") || type || f[1]})`);
      }
    }

    // accessibility a machine can read without a browser
    {
      if (!/<main\b/i.test(html)) access.fail(`${at}: no <main>`);
      if (!/<a\b[^>]*href=["']#(main|content|main-content)[^"']*["']/i.test(html)) access.note(`${at}: no skip link to the main content`);
      for (const b of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/gi)) {
        const ba = b[1];
        if (attr(ba, "aria-label") || attr(ba, "aria-labelledby") || attr(ba, "title") || has(ba, "aria-hidden")) continue;
        if (text(b[2]) || /<title>[^<]+<\/title>|\balt=["'][^"']+["']|aria-label=["'][^"']+["']/i.test(b[2])) continue;
        access.fail(`${at}: a button with no name (${(attr(ba, "class") || "").split(/\s+/)[0] || "no class"})`);
      }
      for (const l of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
        const la = l[1];
        if (!attr(la, "href") || attr(la, "aria-label") || attr(la, "aria-labelledby") || attr(la, "title") || has(la, "aria-hidden")) continue;
        if (text(l[2]) || /<title>[^<]+<\/title>|\balt=["'][^"']+["']|aria-label=["'][^"']+["']/i.test(l[2])) continue;
        access.fail(`${at}: a link with no name (to ${attr(la, "href").slice(0, 60)})`);
      }
      for (const f of html.matchAll(/<iframe\b([^>]*)>/gi)) if (!attr(f[1], "title")) access.fail(`${at}: a frame without a title`);
    }
  }
  if (!lang.failures.length) lang.ok(locales.length > 1 ? `${locales.join(", ")}` : `one: ${(/SITE_LOCALE\s*=\s*["'`]([^"'`]+)/.exec(consts) || [])[1] || "?"}`);
  if (counts.lone) lang.note(`${counts.lone} page${counts.lone === 1 ? "" : "s"} link${counts.lone === 1 ? "s" : ""} no other language (one that exists in one language only is fine)`);
  const outside = [...hosts].filter(([h]) => h !== mediaHost).sort((a, b) => b[1] - a[1]);
  media.ok(`${counts.files} files in dist/${mediaHost && hosts.has(mediaHost) ? `, ${hosts.get(mediaHost)} from ${mediaHost}` : ""}`);
  if (outside.length) media.note(`from other hosts: ${outside.slice(0, 6).map(([h, n]) => `${h} (${n})`).join(", ")}`);
  if (mediaHost && /officialpartner\.work$/.test(mediaHost)) media.note(`the videos are on ${mediaHost}, an OP address: move them to the client's own bucket before handing the site over`);
  forms.ok(counts.forms ? `${counts.forms} form${counts.forms === 1 ? "" : "s"}` : "none");
  access.ok(`${files.length} pages read`);

  /* the current site's addresses */
  const redirects = part("redirects");
  const routes = new Set(htmlFiles(DIST).map((f) => `/${f.replace(/(^|\/)index\.html$/, "").replace(/\.html$/, "")}`.replace(/\/$/, "") || "/"));
  const norm = (u) => (u.split(/[?#]/)[0].replace(/\/$/, "") || "/");
  const rules = conf.redirects || {};
  for (const [from, to] of Object.entries(rules))
    if (!/^https?:/.test(to) && !routes.has(norm(to))) redirects.fail(`${from} goes to ${to}, which is no page`);
  const old = conf.addresses || [];
  const lost = old.filter((a) => !routes.has(norm(a)) && !(norm(a) in rules) && !(a in rules));
  for (const a of lost.slice(0, 10)) redirects.fail(`the current site's ${a} is neither a page nor redirected`);
  if (lost.length > 10) redirects.fail(`and ${lost.length - 10} more addresses`);
  redirects.ok(`${Object.keys(rules).length} redirect${Object.keys(rules).length === 1 ? "" : "s"}, ${old.length} address${old.length === 1 ? "" : "es"} of the current site`);

  /* the icons */
  const icons = part("favicon");
  for (const f of ["favicon.ico", "apple-touch-icon.png"]) if (!existsSync(path.join(DIST, f))) icons.fail(`no ${f}`);
  if (!existsSync(path.join(DIST, "og-image.jpg")) && !existsSync(path.join(DIST, "og-image.png"))) icons.note("no og-image: the pages share their own pictures or none");
  const manifest = (() => { try { return JSON.parse(readFileSync(path.join(DIST, "site.json"), "utf8")); } catch { return {}; } })();
  if (manifest.faviconFrom === "generated" && !there("src/assets/logo/mark.svg")) icons.note("the favicon is the site's initial, a placeholder until the logo's mark (npm run favicon)");
  if (!icons.failures.length) icons.ok(manifest.faviconFrom ? `from ${manifest.faviconFrom}` : "there");

  return finish(parts);
}

function finish(parts) {
  return { parts: parts.map(({ name, failures, notes, said }) => ({ name, failures, notes, said })), failures: parts.reduce((n, p) => n + p.failures.length, 0), notes: parts.reduce((n, p) => n + p.notes.length, 0) };
}

const main = () => {
  const result = audit();
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.failures ? 1 : 0);
  }
  const name = path.basename(ROOT);
  console.log(`Audit of ${name}\n`);
  for (const p of result.parts) {
    const mark = p.failures.length ? "FAIL" : p.notes.length ? "note" : "ok  ";
    console.log(`${mark}  ${p.name.padEnd(14)} ${p.said.join("; ")}`);
    for (const f of p.failures.slice(0, 12)) console.log(`        x ${f}`);
    if (p.failures.length > 12) console.log(`        x and ${p.failures.length - 12} more`);
    for (const n of p.notes.slice(0, 6)) console.log(`        - ${n}`);
    if (p.notes.length > 6) console.log(`        - and ${p.notes.length - 6} more`);
  }
  console.log(`\n${name}: ${result.failures} failure${result.failures === 1 ? "" : "s"}, ${result.notes} note${result.notes === 1 ? "" : "s"}`);
  process.exit(result.failures ? 1 : 0);
};
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
