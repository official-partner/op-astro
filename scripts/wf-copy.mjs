// Every text of the wireframes that carries no mark comes from somewhere (docs/wireframes.md, Checks; OP's skill
// op-wireframes): the client's copy deck and the team's notes on it (review/copy/), the current site's content kept
// there too, or the interface's words (the kit's, the map's `words`, and PROJECT.md's « Wireframes: interface words »).
// A final text found nowhere fails: it is ours (proposed), still to write (lorem) or to decide, and must say so.
//
//   npm run wf-copy            what came from nowhere; exits 1 when there is one
//   npm run wf-copy -- --all   every text and where it was found
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./lib/site.mjs";
import { map, pages, items, texts, named } from "./lib/wf.mjs";

const m = map();
if (!m) {
  console.log("No wireframes here (src/data/wf/site.json).");
  process.exit(0);
}
const read = (p) => { try { return readFileSync(path.join(ROOT, p), "utf8"); } catch { return ""; } };
// the interface's words: the kit's, in English and French, then the site's own
const KIT = ["Logo", "Menu", "Close", "Fermer", "Send", "Envoyer", "All", "Tout", "Previous", "Next", "Précédent", "Suivant",
  "Back to", "Retour à", "Phone", "Téléphone", "Email", "Courriel", "Address", "Adresse", "Contact", "Copy email",
  "Copier le courriel", "Open in mail app", "Ouvrir dans le courriel", "See the case study", "See all", "Take me there",
  "Voir", "Name", "Nom", "Company", "Entreprise", "Credits", "Crédits", "Services", "More", "Follow", "Work", "About",
  "Home", "Accueil", "Pages", "Badge", "Logo", "Instagram", "LinkedIn", "Vimeo", "Facebook", "YouTube", "TikTok"];
const project = read("PROJECT.md");
const ownAt = project.search(/^#+ *Wireframes: interface words\s*$/m);
const ownPart = ownAt < 0 ? "" : project.slice(ownAt).split("\n").slice(1).join("\n").split(/^#+ /m)[0];
const own = ownPart
  .split(/\n|,/).map((w) => w.replace(/^[-*\s]+|[`«»]/g, "").trim()).filter(Boolean);
const words = new Set([...KIT, ...Object.values(m.words ?? {}), ...own].map((w) => norm(w)));

function norm(text) {
  return String(text)
    .normalize("NFC")
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/ /g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}
// the sources, as one text: every file of review/copy/
const files = (dir) => {
  const at = path.join(ROOT, dir);
  if (!statSync(at, { throwIfNoEntry: false })?.isDirectory()) return [];
  return readdirSync(at, { recursive: true }).map((f) => path.join(dir, String(f))).filter((f) => /\.(md|txt)$/.test(f) && !/README\.md$/.test(f));
};
const sources = files("review/copy");
const corpus = norm(sources.map(read).join("\n").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1"));
const found = (text) => {
  const t = norm(text).replace(/^"|"$/g, "");
  if (!t || /^[\d\s.,:·/+%-]+$/.test(t)) return "a number";
  if (words.has(t)) return "an interface word";
  if (corpus.includes(t)) return "the copy";
  // a label made of parts (« 01 · Events »): each part from somewhere
  const parts = t.split(" · ");
  if (parts.length > 1 && parts.every((p) => found(p))) return "its parts";
  return "";
};

const all = process.argv.includes("--all");
const lost = [];
let checked = 0;
const look = (file, list) => {
  for (const t of list) {
    if (t.state || named(t.text) || !t.text.trim()) continue;
    checked += 1;
    const from = found(t.text);
    if (all) console.log(`${from ? "ok  " : "NONE"} ${file} ${t.where}: ${t.text.slice(0, 80)}${from ? ` (${from})` : ""}`);
    if (!from) lost.push({ file, where: t.where, text: t.text });
  }
};
for (const p of pages()) {
  look(p.file, texts(p.data.items, "items"));
  if (p.kind === "template") for (const it of items(p.collection)) if (it.data.visible !== false) look(it.file, texts(it.data, ""));
}
look("src/data/wf/site.json", texts({ nav: m.nav, banner: m.banner, menu: m.menu, footer: m.footer, logo: m.logo,
  buttons: [...(m.pages ?? []), ...(m.templates ?? [])].map((p) => p.button).filter(Boolean) }, ""));

if (!sources.length) console.log("No copy in review/copy/ yet: every final text must be an interface word.");
if (lost.length) {
  console.error(`WF-COPY: ${lost.length} of ${checked} final texts come from nowhere (not in review/copy/, not an interface word):`);
  for (const l of lost.slice(0, 60)) console.error(`  ${l.file}  ${l.where}: ${l.text.length > 100 ? `${l.text.slice(0, 99)}…` : l.text}`);
  console.error("Mark each as what it is (pending: proposed, write or decide), or add its source to review/copy/, or the word to PROJECT.md's « Wireframes: interface words ».");
  process.exit(1);
}
console.log(`WF-COPY: ${checked} final texts, each from the copy (${sources.length} file${sources.length === 1 ? "" : "s"} in review/copy/) or an interface word.`);
