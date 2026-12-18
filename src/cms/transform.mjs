/* The site's files and Sanity's documents, one into the other, by src/cms/model.mjs. Plain JavaScript: the seed script
   (Node), the Studio (its schema's type names) and the site's build (src/utils/cms.ts) all read it.

   toSanity(fields, json, ctx)    a file's object → Sanity's (ctx.image(path) → a Sanity image)
   fromSanity(fields, doc, ctx)   Sanity's object → the file's shape (ctx.image(value) → what the site reads: a path
                                  string, or { src, width, height }; ctx.blank: "" for a missing text, so a list's
                                  check holds, or undefined, so a collection's optional field stays empty)

   A field with `marks` comes back from Sanity through onlyMarks() (marks.mjs): its allowed tags and no other.
   A rich text (`rich`, `lrich`) is HTML in the files and Portable Text in Sanity (portable.mjs), its paragraphs and
   its marks only. One that replaces a list of paragraphs (`was: "paragraphs"`, an `lpars`) is read from that list while
   a document has not been moved yet (docs/sanity.md, Rich text), so a build never shows it empty.

   Going there and back gives the file again, key for key: scripts/sanity-seed.mjs --check proves it on every list
   and every item before anything is imported. */
import { LANGUAGES } from "./model.mjs";
import { onlyMarks, richMarks } from "./marks.mjs";
import { blocksToHtml, htmlToBlocks } from "./portable.mjs";

const [OWN, ...OTHERS] = LANGUAGES;
const keyIn = (name, lang) => name + lang.suffix;

/** The Sanity type name of a list's items, or of a list of objects inside them: `care` → `careItem`,
 *  `workouts` and `left` → `workoutsItemLeft`. */
export const memberType = (parent, field) => (field ? parent + field[0].toUpperCase() + field.slice(1) : `${parent}Item`);

export function toSanity(fields, json, ctx, typeName) {
  const out = {};
  for (const fl of fields) {
    const v = json[fl.name];
    switch (fl.kind) {
      case "lstr":
      case "ltxt": {
        const loc = { _type: fl.kind === "lstr" ? "localeString" : "localeText" };
        let any = false;
        for (const lang of LANGUAGES) {
          const x = json[keyIn(fl.name, lang)];
          if (x !== undefined) {
            loc[lang.id] = x;
            any = true;
          }
        }
        if (any) out[fl.name] = loc;
        break;
      }
      case "lpars": {
        const own = json[keyIn(fl.name, OWN)];
        if (!Array.isArray(own)) break;
        out[fl.name] = own.map((p, i) => {
          const loc = { _key: `p${i + 1}`, _type: "localeText", [OWN.id]: p };
          for (const lang of OTHERS) {
            const list = json[keyIn(fl.name, lang)];
            if (Array.isArray(list) && list[i] !== undefined) loc[lang.id] = list[i];
          }
          return loc;
        });
        break;
      }
      case "rich":
        if (typeof v === "string") out[fl.name] = htmlToBlocks(v);
        break;
      case "lrich": {
        const loc = {};
        for (const lang of LANGUAGES) {
          const x = json[keyIn(fl.name, lang)];
          if (typeof x === "string") loc[lang.id] = htmlToBlocks(x);
        }
        if (Object.keys(loc).length) out[fl.name] = loc;
        break;
      }
      case "img":
        if (v) out[fl.name] = ctx.image(v);
        break;
      case "objs":
        if (Array.isArray(v)) {
          const t = memberType(typeName, fl.name);
          out[fl.name] = v.map((o) => ({ _key: o.id, _type: t, ...toSanity(fl.of, o, ctx, t) }));
        }
        break;
      default:
        if (v !== undefined) out[fl.name] = v;
    }
  }
  return out;
}

/* A value of another sort than its field asks for never reaches a page (Dec 18: a draft held a list of one string
   where a text was, written by OP's Edit, and B.CYCLE's home, which wanted a string, answered 500 in OP's frame for an
   hour). Sanity checks a type in the Studio only: what an API wrote comes as it was written. So each value is read as
   its field's kind or not at all: a text held in a list of one is that text, a number where a text is is its figures,
   anything else is the field left empty, said once in the logs (`ctx.warn`, else console.warn). The page shows the
   rest. */
const sortOf = (x) => (x === null ? "null" : Array.isArray(x) ? "list" : typeof x);
function reader(ctx) {
  const said = new Set();
  const warn = (field, x, want) => {
    const line = `[sanity] « ${field} » holds a ${sortOf(x)} where a ${want} is asked: read as empty`;
    if (said.has(line)) return;
    said.add(line);
    (ctx.warn ?? console.warn)(line);
  };
  /** a text, or undefined */
  const text = (field, x) => {
    if (x === undefined || x === null || typeof x === "string") return x ?? undefined;
    if (Array.isArray(x) && x.length === 1 && typeof x[0] === "string") return x[0];
    if (typeof x === "number" || typeof x === "boolean") return String(x);
    warn(field, x, "text");
    return undefined;
  };
  /** an object (a localized field, a picture), or undefined */
  const object = (field, x) => {
    if (x === undefined || x === null) return undefined;
    if (typeof x === "object" && !Array.isArray(x)) return x;
    warn(field, x, "group of fields");
    return undefined;
  };
  /** a list of objects (a list's items, a rich text's blocks), the others left out; a rich text held in a list of one */
  const objects = (field, x) => {
    if (x === undefined || x === null) return undefined;
    if (!Array.isArray(x)) {
      warn(field, x, "list");
      return undefined;
    }
    const inner = x.length === 1 && Array.isArray(x[0]) ? x[0] : x;
    const kept = inner.filter((o) => o && typeof o === "object" && !Array.isArray(o));
    if (kept.length !== inner.length) warn(`${field}[]`, inner.find((o) => !(o && typeof o === "object" && !Array.isArray(o))), "group of fields");
    return kept;
  };
  return { text, object, objects, warn };
}

export function fromSanity(fields, doc, ctx) {
  const out = {};
  const blank = (x) => (x === undefined || x === null ? ctx.blank : x);
  const as = reader(ctx);
  if (doc !== undefined && doc !== null && (typeof doc !== "object" || Array.isArray(doc))) doc = undefined;
  for (const fl of fields) {
    const v = doc?.[fl.name];
    // a field shown as HTML (its `marks`) holds those tags and no other, whatever was typed in Sanity (marks.mjs)
    const safe = (x) => (fl.marks && typeof x === "string" ? onlyMarks(x, fl.marks) : x);
    switch (fl.kind) {
      case "lstr":
      case "ltxt": {
        const loc = as.object(fl.name, v);
        for (const lang of LANGUAGES) {
          const x = safe(blank(as.text(`${fl.name}.${lang.id}`, loc?.[lang.id])));
          if (x !== undefined) out[keyIn(fl.name, lang)] = x;
        }
        break;
      }
      case "lpars": {
        const pars = as.objects(fl.name, v) ?? [];
        for (const lang of LANGUAGES) out[keyIn(fl.name, lang)] = pars.map((p) => safe(as.text(`${fl.name}[].${lang.id}`, p[lang.id]) ?? ""));
        break;
      }
      // a rich text: its blocks as HTML, kept to the paragraphs and the marks its field allows
      case "rich": {
        const blocks = typeof v === "string" ? htmlToBlocks(v) : as.objects(fl.name, v);
        const x = blocks === undefined ? ctx.blank : onlyMarks(blocksToHtml(blocks), richMarks(fl.marks));
        if (x !== undefined) out[fl.name] = x;
        break;
      }
      case "lrich": {
        const loc = as.object(fl.name, v);
        for (const lang of LANGUAGES) {
          const old = v === undefined && fl.was && Array.isArray(doc?.[fl.was]) ? doc[fl.was] : null;
          if (old) {
            out[keyIn(fl.name, lang)] = onlyMarks(old.map((p) => `<p>${as.text(`${fl.was}[].${lang.id}`, p?.[lang.id]) ?? ""}</p>`).join(""), richMarks(fl.marks));
            continue;
          }
          const held = loc?.[lang.id];
          const blocks = typeof held === "string" ? htmlToBlocks(held) : as.objects(`${fl.name}.${lang.id}`, held);
          const x = blocks === undefined ? ctx.blank : onlyMarks(blocksToHtml(blocks), richMarks(fl.marks));
          if (x !== undefined) out[keyIn(fl.name, lang)] = x;
        }
        break;
      }
      case "img": {
        const held = as.object(fl.name, v);
        const pic = held ? ctx.image(held) : undefined;
        if (pic !== undefined) out[fl.name] = pic;
        else if (ctx.blank !== undefined) out[fl.name] = ctx.blank;
        break;
      }
      case "objs":
        out[fl.name] = (as.objects(fl.name, v) ?? []).map((o) => ({ id: o._key, ...fromSanity(fl.of, o, ctx) }));
        break;
      case "str":
      case "txt": {
        const x = safe(blank(as.text(fl.name, v)));
        if (x !== undefined) out[fl.name] = x;
        break;
      }
      case "enum": {
        const x = as.text(fl.name, v);
        if (x !== undefined) out[fl.name] = x;
        break;
      }
      case "tags": {
        if (v === undefined || v === null) break;
        if (!Array.isArray(v)) {
          as.warn(fl.name, v, "list of words");
          break;
        }
        out[fl.name] = v.filter((w) => typeof w === "string");
        break;
      }
      case "num": {
        const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
        if (typeof n === "number" && Number.isFinite(n)) out[fl.name] = n;
        else if (v !== undefined && v !== null) as.warn(fl.name, v, "number");
        break;
      }
      case "bool":
        if (typeof v === "boolean") out[fl.name] = v;
        else if (v !== undefined && v !== null) as.warn(fl.name, v, "yes or no");
        break;
      default:
        if (v !== undefined && v !== null) out[fl.name] = v;
    }
  }
  return out;
}

/** A list's document from its file: `{ items: [...] }` → `{ _id, _type, items: [{ _key, _type, … }] }`. */
export function listToSanity(list, json, ctx) {
  const t = memberType(list.type);
  return {
    _id: list.type,
    _type: list.type,
    items: json.items.map((it) => ({ _key: it.id, _type: t, ...toSanity(list.fields, it, ctx, t) })),
  };
}

/** A list's file shape from its document: what `import data from "@/data/<file>.json"` gives. */
export function listFromSanity(list, doc, ctx) {
  const items = reader(ctx).objects("items", doc && typeof doc === "object" ? doc.items : undefined) ?? [];
  return { items: items.map((it) => ({ id: it._key, ...fromSanity(list.fields, it, ctx) })) };
}
