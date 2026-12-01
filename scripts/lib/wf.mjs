// What the wireframes' checks share (docs/wireframes.md): the map, each page's file, each template's items, read
// from the sources as written (no build), and every text of them with its place and its state.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { ROOT } from "./site.mjs";

export const WF_DIR = "src/data/wf";
const json = (file) => JSON.parse(readFileSync(path.join(ROOT, file), "utf8"));
const exists = (p) => statSync(path.join(ROOT, p), { throwIfNoEntry: false });

/** The map, or null when the site has no wireframes. */
export function map() {
  return exists(`${WF_DIR}/site.json`) ? json(`${WF_DIR}/site.json`) : null;
}

/** The items of a collection, from their files: [{ id, file, data }]. */
export function items(collection) {
  const dir = `src/content/${collection}`;
  if (!exists(dir)) return [];
  return readdirSync(path.join(ROOT, dir))
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => ({ id: f.replace(/\.json$/, ""), file: `${dir}/${f}`, data: json(`${dir}/${f}`) }));
}

/** Every page of the map and every template, in the map's order: { id, title, file, kind, sections | items }. */
export function pages() {
  const m = map();
  if (!m) return [];
  const out = m.pages.map((p) => ({ id: p.id, title: p.title, path: p.path, option: p.option, kind: "page", file: `${WF_DIR}/${p.id}.json`, data: json(`${WF_DIR}/${p.id}.json`) }));
  for (const t of m.templates ?? [])
    out.push({ id: t.id, title: t.title, path: t.path, kind: "template", collection: t.collection, file: `${WF_DIR}/${t.id}.json`, data: json(`${WF_DIR}/${t.id}.json`) });
  return out;
}

// keys that hold no words of the page: addresses, ids, kinds, a picture's place, mappings
const NOT_WORDS = new Set(["id", "type", "to", "byTo", "shape", "group", "list", "kind", "columns", "logos", "half", "hidden", "copy", "pending", "neighbours", "card", "option", "path", "collection", "lang", "visual", "media", "film", "reel", "order", "visible", "draft", "slug", "service", "current"]);

/** Every text of a value, as [{ where, key, text, state }]: `state` from the `pending` of the object that holds it
 *  (its key, or key.n in a list). `skip` leaves keys out (a section's team name). */
export function texts(value, where = "", holder = null, key = "", out = [], root = undefined) {
  // a collection's item keeps its rows' states in its own `pending` (`credits.2.value`): the root's, by the path
  if (root === undefined) root = (value && typeof value === "object" && !Array.isArray(value) && value.pending) || {};
  if (typeof value === "string") {
    out.push({ where, key, text: value, state: holder?.pending?.[key] ?? root[where] });
    return out;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => {
      if (typeof v === "string") out.push({ where: `${where}.${i}`, key: `${key}.${i}`, text: v, state: holder?.pending?.[`${key}.${i}`] ?? root[`${where}.${i}`] });
      else texts(v, `${where}.${i}`, null, "", out, root);
    });
    return out;
  }
  if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      // a key that names no words is skipped when it holds none (a grid's `columns`, never the foot's columns of links)
      if (NOT_WORDS.has(k) && (["pending", "card", "neighbours"].includes(k) || typeof v !== "object" || v === null || (Array.isArray(v) && v.every((x) => typeof x !== "object")))) continue;
      if (k === "groups" && Array.isArray(v) && v.every((x) => typeof x === "string")) continue; // a card's filter groups
      if (k === "name" && value.type) continue; // a section's own name is the team's, never on the page
      texts(v, where ? `${where}.${k}` : k, value, k, out, root);
    }
  }
  return out;
}

/** A text that names something else: a fact (@email) or an item's field ({client}). */
export const named = (text) => /^@[a-zA-Z]+$/.test(text) || /\{[a-zA-Z0-9_.|]+\}/.test(text) || /^(\.\.?\/|\/)/.test(text);
