// The site's content as Sanity documents, ready to import once (docs/sanity.md, Import).
//
//   npm run sanity:seed             writes studio/seed/production.ndjson (git-ignored: it names this machine's files)
//   npm run sanity:seed -- --check  only checks that every list and every item comes back from Sanity's shape as it is
//                                   in its file, key for key (src/cms/transform.mjs, both ways); exits 1 when not
//
// Each list of src/data/ named in src/cms/model.mjs becomes one document (its `_id` is its type: `care`), each item of
// a collection one document (`instructor-<slug>`). A picture is sent with its file (`_sanityAsset`), which
// `sanity dataset import` uploads; nothing is written to Sanity from here.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { COLLECTIONS, LISTS, PAGES } from "../src/cms/model.mjs";
import { fromSanity, listFromSanity, listToSanity, toSanity } from "../src/cms/transform.mjs";
import { seedImage } from "../src/cms/seed-image.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const read = (p) => JSON.parse(readFileSync(path.join(ROOT, p), "utf8"));

/** A picture of a list (a path under src/assets/) or of a collection's item (a path from the item's file). */
const imageFrom = (base) => (p) => ({
  _type: "image",
  _sanityAsset: `image@${pathToFileURL(path.resolve(ROOT, base, p)).href}`,
});

const docs = [];
const problems = [];

/** The first difference between two values, as a path, or undefined. */
function differs(a, b, at = "") {
  if (isDeepStrictEqual(a, b)) return undefined;
  if (a && b && typeof a === "object" && typeof b === "object") {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const d = differs(a[k], b[k], `${at}.${k}`);
      if (d) return d;
    }
  }
  return `${at || "(whole)"}: ${JSON.stringify(a)?.slice(0, 80)} ≠ ${JSON.stringify(b)?.slice(0, 80)}`;
}

for (const pg of PAGES) {
  const file = `src/data/${pg.file}.json`;
  const json = read(file);
  const doc = { _id: pg.type, _type: pg.type, ...toSanity(pg.fields, json, { image: imageFrom("src/assets") }, pg.type) };
  docs.push(doc);
  const back = fromSanity(pg.fields, doc, { blank: "", image: (v) => seedImage(v, path.join(ROOT, "src/assets")) });
  const d = differs(json, back);
  if (d) problems.push(`${file} ${d}`);
}

for (const list of LISTS) {
  const file = `src/data/${list.file}.json`;
  const json = read(file);
  const doc = listToSanity(list, json, { image: imageFrom("src/assets") });
  docs.push(doc);
  const back = listFromSanity(list, doc, { blank: "", image: (v) => seedImage(v, path.join(ROOT, "src/assets")) });
  const d = differs(json, back);
  if (d) problems.push(`${file} ${d}`);
}

for (const col of COLLECTIONS) {
  const dir = `src/content/${col.collection}`;
  for (const name of readdirSync(path.join(ROOT, dir)).filter((n) => n.endsWith(".json")).sort()) {
    const id = name.replace(/\.json$/, "");
    const json = read(`${dir}/${name}`);
    const doc = {
      _id: `${col.type}-${id}`,
      _type: col.type,
      slug: { _type: "slug", current: id },
      ...toSanity(col.fields, json, { image: imageFrom(dir) }, col.type),
    };
    docs.push(doc);
    const back = fromSanity(col.fields, doc, { blank: undefined, image: (v) => seedImage(v, path.join(ROOT, dir)) });
    const d = differs(json, back);
    if (d) problems.push(`${dir}/${name} ${d}`);
  }
}

if (problems.length) {
  console.error(`sanity-seed: ${problems.length} item(s) do not come back as they are written:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`sanity-seed: ${docs.length} documents (${PAGES.length} pages, ${LISTS.length} lists, ${docs.length - PAGES.length - LISTS.length} items), all come back as written`);
if (check) process.exit(0);

const out = path.join(ROOT, "studio/seed/production.ndjson");
mkdirSync(path.dirname(out), { recursive: true });
writeFileSync(out, docs.map((d) => JSON.stringify(d)).join("\n") + "\n");
console.log(`sanity-seed: written ${path.relative(ROOT, out)}`);
