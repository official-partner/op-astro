/* Where the client's content comes from (docs/sanity.md): Sanity when the build is given a project, else the site's
   files, the same shape either way, so a page reads `await list("care", care)` and never knows which.

   - A project set (op.config.json's « sanity », src/utils/sanity-config.ts): every list of src/cms/model.mjs and every item of its collections is
     read from Sanity once per build, its published documents (SANITY_DATASET, default « production »; SANITY_TOKEN
     when the dataset is private), and turned back into the files' shape (src/cms/transform.mjs). A picture is
     Sanity's, cropped as the client cropped it, given as { src, width, height }: Astro downloads and optimises it at
     the build, so visitors are served by Cloudflare, never by Sanity's CDN.
   - SANITY_SEED=studio/seed/production.ndjson (a path): the same, read from the seed made by `npm run sanity:seed`, its
     pictures back to the files' own. A check, not a source: the site built this way must be the site built from its
     files, page for page (docs/sanity.md, Checks).
   - Neither: the files, as before. A document Sanity does not have yet is read from its file too, with a warning.
   On the staging (an OP_LIVE build, rendered per request) Sanity is read again every few seconds (FRESH), so a
   publish shows without a build; and a request in the Studio's draft mode (src/utils/sanity-preview.ts) reads the
   drafts, with the token and Sanity's invisible marks on its words, for that request only.
   Either way each text field of the model comes set by the rules of its language (src/cms/typeset.mjs: no-break
   spaces, curly quotes, the language's punctuation; Dec 15), at the build or on the staging's server, never in the
   visitor's browser: what the client stored stays theirs, the page shows it set. */
import { SANITY_TOKEN } from "astro:env/server";
import { COLLECTIONS, LISTS, PAGES, TYPES, UNMARKED as NOT_WORDS } from "../cms/model.mjs";
import { DATASET as SANITY_DATASET, PROJECT_ID as SANITY_PROJECT_ID, STUDIO_URL } from "./sanity-config.ts";
import { fromSanity, listFromSanity } from "../cms/transform.mjs";
import { typesetFields } from "../cms/typeset.mjs";
import { LANGUAGES } from "../cms/model.mjs";
import { SITE_LOCALES } from "../consts.ts";
import type { RemotePicture } from "./content.ts";
import { currentPreview, type Preview } from "./sanity-preview.ts";

type Doc = Record<string, unknown> & { _id: string; _type: string };
type Asset = { _id: string; url: string; w: number; h: number };
type Snapshot = { docs: Doc[]; assets: Map<string, Asset>; seed: boolean };

const SEED = typeof process !== "undefined" ? process.env?.SANITY_SEED : undefined;
const API = "v2025-02-19";

/** True when the build reads Sanity (or its seed) rather than the files. */
export const CMS: boolean = Boolean(SANITY_PROJECT_ID || SEED);

/* astro.config.mjs's define: true in a build of the staging (rendered per request) */
declare const __OP_LIVE__: boolean;
/* how long the staging keeps what it read of the published content, in ms */
const FRESH = 5000;
/* how long a page waits for Sanity, in ms (Sam, Dec 16: « des fois les pages loadent juste pas »): on the staging and
   in OP's frame, past it the page shows what it has (the last content read, else the files; the published words in
   place of the drafts) rather than wait on; a build waits longer, then stops (better no deploy than old words) */
const WAIT = __OP_LIVE__ ? 4000 : 30000;

let snapshot: Promise<Snapshot> | undefined;
let lastGood: Snapshot | undefined;
let readAt = 0;
const previews = new WeakMap<Preview, Promise<Snapshot>>();

async function fromSeed(file: string): Promise<Snapshot> {
  const { readFileSync } = await import("node:fs");
  const docs = readFileSync(file, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Doc);
  return { docs, assets: new Map(), seed: true };
}

const QUERY = `{
  "docs": *[_type in $types],
  "assets": *[_type == "sanity.imageAsset"]{ _id, url, "w": metadata.dimensions.width, "h": metadata.dimensions.height }
}`;

async function fromSanityApi(): Promise<Snapshot> {
  const url = new URL(`https://${SANITY_PROJECT_ID}.api.sanity.io/${API}/data/query/${SANITY_DATASET}`);
  url.searchParams.set("query", QUERY);
  url.searchParams.set("$types", JSON.stringify(TYPES));
  url.searchParams.set("perspective", "published");
  let res = await fetch(url, { headers: SANITY_TOKEN ? { Authorization: `Bearer ${SANITY_TOKEN}` } : {}, signal: AbortSignal.timeout(WAIT) });
  // a token Sanity no longer knows (deleted, rotated): a public dataset is read without it
  if (res.status === 401 && SANITY_TOKEN) res = await fetch(url, { signal: AbortSignal.timeout(WAIT) });
  if (!res.ok) throw new Error(`Sanity answered ${res.status} for project ${SANITY_PROJECT_ID}, dataset ${SANITY_DATASET}: ${await res.text()}`);
  const { result } = (await res.json()) as { result: { docs: Doc[]; assets: Asset[] } };
  return { docs: result.docs, assets: new Map(result.assets.map((a) => [a._id, a])), seed: false };
}

/* the drafts, as the Studio shows them: each document's draft where there is one, else its published version, its
   words marked for the Studio (stega). What is not shown as words is never marked: an id, a link, a choice the page's
   code compares (a footer group, a studio of an instructor), the <head>'s words (and src/utils/sanity-preview.ts's
   clean() for the rest of the head). */
const UNMARKED = new Set<string>(NOT_WORDS);

/* the model's languages with their locale (« fr » → « fr-CA »), for the rules each text is set by */
const LOCALES = LANGUAGES.map((lang) => ({
  ...lang,
  locale: SITE_LOCALES.find((l) => l.split("-")[0].toLowerCase() === lang.id) ?? lang.id,
}));
type Field = { name: string; kind: string; marks?: string[]; of?: Field[] };
/** An object in the files' shape with its text fields set by the rules of their language (src/cms/typeset.mjs). */
const typeset = <T>(fields: Field[], data: T): T => typesetFields(fields, data, LOCALES, NOT_WORDS) as T;
const typesetList = <T>(fields: Field[], data: T): T => {
  const items = (data as { items?: unknown[] })?.items;
  return Array.isArray(items) ? ({ ...data, items: items.map((it) => typeset(fields, it)) } as T) : data;
};
/** A collection's item's data with its text fields set (src/utils/content.ts: Sanity's items and the files' alike). */
export function typesetItem<D>(collection: string, data: D): D {
  const model = COLLECTIONS.find((c) => c.collection === collection);
  return model ? typeset(model.fields as Field[], data) : data;
}
async function fromSanityDrafts(preview: Preview): Promise<Snapshot> {
  if (!SANITY_TOKEN && preview.perspective !== "published") throw new Error("the Studio's draft mode needs SANITY_TOKEN (a Viewer token, the Worker's secret)");
  const { createClient } = await import("@sanity/client/stega");
  const client = createClient({
    projectId: SANITY_PROJECT_ID as string,
    dataset: SANITY_DATASET,
    apiVersion: API.slice(1),
    useCdn: false,
    ...(SANITY_TOKEN ? { token: SANITY_TOKEN } : {}),
    perspective: preview.perspective,
    stega: {
      enabled: true,
      studioUrl: STUDIO_URL,
      // an empty text stays empty: marked, it would be a text the page shows (an empty line where a studio has no
      // building, Sam, Dec 11)
      filter: (props) =>
        props.value.trim() !== "" &&
        !props.sourcePath.some((seg) => typeof seg === "string" && UNMARKED.has(seg)) &&
        props.filterDefault(props),
    },
  });
  const asked = Date.now();
  const result = await client.fetch<{ docs: Doc[]; assets: Asset[] }>(QUERY, { types: TYPES }, { signal: AbortSignal.timeout(WAIT) });
  preview.took = Date.now() - asked; // said on the page's answer (src/middleware.ts, Server-Timing)
  return { docs: result.docs, assets: new Map(result.assets.map((a) => [a._id, a])), seed: false };
}

function read(): Promise<Snapshot> {
  if (SEED) return (snapshot ??= fromSeed(SEED));
  const preview = currentPreview();
  if (preview) {
    let p = previews.get(preview);
    if (!p) {
      p = fromSanityDrafts(preview).catch((err) => {
        // said on the page in the Studio's frame (SanityPreview.astro), never a blank error page
        preview.error = err instanceof Error ? err.message : String(err);
        console.error(`[sanity] drafts: ${preview.error}`);
        return currentPublished();
      });
      previews.set(preview, p);
    }
    return p;
  }
  return currentPublished();
}

function currentPublished(): Promise<Snapshot> {
  if (__OP_LIVE__ && Date.now() - readAt > FRESH) snapshot = undefined;
  if (!snapshot) {
    readAt = Date.now();
    snapshot = fromSanityApi().then(
      (s) => (lastGood = s),
      (err) => {
        // a static build stops (better no deploy than the files' old words); the staging keeps showing the last
        // content it read, else the files, and asks Sanity again at its next page
        snapshot = undefined;
        if (!__OP_LIVE__) throw err;
        console.warn(`[sanity] ${err instanceof Error ? err.message : err}: the last content read is shown`);
        return lastGood ?? { docs: [], assets: new Map(), seed: false };
      },
    );
  }
  return snapshot;
}

type SanityImage = { asset?: { _ref?: string }; crop?: { top: number; bottom: number; left: number; right: number }; _sanityAsset?: string };

/* What the static build asks Sanity's CDN for. Unasked, the CDN compresses the picture again (a JPEG to a fetch that
   does not say it takes WebP), then Astro compresses that: on Muze's portraits 42 dB against the original where one
   compression gives 46 (Dec 16). Lossless PNG is the picture's own pixels, so Astro compresses once, as from a file:
   about 1 to 3 MB a picture, at the build only. The staging hands the CDN's picture through as it is (passthrough,
   which says nothing of WebP): asked for WebP, a pose is 75 kB where it came as a 742 kB PNG. */
const FETCHED = __OP_LIVE__ ? ["fm=webp"] : ["fm=png"];

/** A Sanity picture as the site reads it: { src, width, height }, cropped as the client cropped it in the Studio. */
function remote(value: SanityImage, assets: Map<string, Asset>): RemotePicture | undefined {
  const asset = value.asset?._ref ? assets.get(value.asset._ref) : undefined;
  if (!asset) return undefined;
  const address = (params: string[]) => (params.length ? `${asset.url}?${params.join("&")}` : asset.url);
  const c = value.crop;
  if (!c || c.top + c.bottom + c.left + c.right === 0) return { src: address(FETCHED), width: asset.w, height: asset.h };
  const x = Math.round(c.left * asset.w);
  const y = Math.round(c.top * asset.h);
  const w = Math.round(asset.w * (1 - c.left - c.right));
  const h = Math.round(asset.h * (1 - c.top - c.bottom));
  return { src: address([`rect=${x},${y},${w},${h}`, ...FETCHED]), width: w, height: h };
}

/** A picture of the seed back to its path from `base` (a list's: from src/assets/; an item's: from its file). */
async function seedPath(value: SanityImage, base: string): Promise<string | undefined> {
  const { seedImage } = await import("../cms/seed-image.mjs");
  const { resolve } = await import("node:path");
  return seedImage(value, resolve(base));
}

/** A list of src/data/ (its file's name: « care »), from Sanity when the build reads it, else `file` (the file's own
 *  import, which is also the shape given back). */
export async function list<T>(name: string, file: T): Promise<T> {
  const model = LISTS.find((l) => l.file === name);
  if (!CMS) return model ? typesetList(model.fields as Field[], file) : file;
  if (!model) throw new Error(`src/cms/model.mjs has no list « ${name} »`);
  const { docs, assets, seed } = await read();
  const doc = docs.find((d) => d._id === model.type);
  if (!doc) {
    console.warn(`[sanity] no document « ${model.type} » yet: src/data/${name}.json is read`);
    return typesetList(model.fields as Field[], file);
  }
  const pictures = new Map<SanityImage, string | RemotePicture | undefined>();
  if (seed) for (const v of imagesIn(doc)) pictures.set(v, await seedPath(v, "src/assets"));
  const image = (v: SanityImage) => (seed ? pictures.get(v) : remote(v, assets));
  return typesetList(model.fields as Field[], listFromSanity(model, doc, { blank: "", image }) as T);
}

/** A page's words and pictures (src/data/page-<name>.json: « page-home »), from Sanity when the build reads it, else
 *  `file`, the file's own import. */
export async function page<T>(name: string, file: T): Promise<T> {
  const model = PAGES.find((p) => p.file === name);
  if (!CMS) return model ? typeset(model.fields as Field[], file) : file;
  if (!model) throw new Error(`src/cms/model.mjs has no page « ${name} »`);
  const { docs, assets, seed } = await read();
  const doc = docs.find((d) => d._id === model.type);
  if (!doc) {
    console.warn(`[sanity] no document « ${model.type} » yet: src/data/${name}.json is read`);
    return typeset(model.fields as Field[], file);
  }
  const pictures = new Map<SanityImage, string | RemotePicture | undefined>();
  if (seed) for (const v of imagesIn(doc)) pictures.set(v, await seedPath(v, "src/assets"));
  const image = (v: SanityImage) => (seed ? pictures.get(v) : remote(v, assets));
  return typeset(model.fields as Field[], fromSanity(model.fields, doc, { blank: "", image }) as T);
}

/** A collection's items from Sanity, as { id, data } with each picture as the files give it (a path from the item's
 *  file) or as Sanity's ({ src, width, height }); src/utils/content.ts resolves both. */
export async function collectionItems(collection: string): Promise<{ id: string; data: Record<string, unknown> }[] | undefined> {
  if (!CMS) return undefined;
  const model = COLLECTIONS.find((c) => c.collection === collection);
  if (!model) return undefined;
  const { docs, assets, seed } = await read();
  const found = docs.filter((d) => d._type === model.type && !d._id.startsWith("drafts."));
  if (!found.length) {
    console.warn(`[sanity] no « ${model.type} » yet: src/content/${collection}/ is read`);
    return undefined;
  }
  const out = [];
  for (const doc of found) {
    const pictures = new Map<SanityImage, string | RemotePicture | undefined>();
    if (seed) for (const v of imagesIn(doc)) pictures.set(v, await seedPath(v, `src/content/${collection}`));
    const image = (v: SanityImage) => (seed ? pictures.get(v) : remote(v, assets));
    const id = (doc.slug as { current?: string } | undefined)?.current ?? doc._id;
    const data = fromSanity(model.fields, doc, { blank: undefined, image }) as Record<string, unknown>;
    // a list of words left empty in the Studio is an empty list, as the collection's schema gives it (`.default([])`)
    for (const fl of model.fields) if (fl.kind === "tags" && data[fl.name] === undefined) data[fl.name] = [];
    out.push({ id, data });
  }
  return out;
}

/* every Sanity image inside a document, wherever it is */
function imagesIn(value: unknown, found: SanityImage[] = []): SanityImage[] {
  if (Array.isArray(value)) value.forEach((v) => imagesIn(v, found));
  else if (value && typeof value === "object") {
    const o = value as Record<string, unknown>;
    if (o._type === "image") found.push(o as SanityImage);
    else Object.values(o).forEach((v) => imagesIn(v, found));
  }
  return found;
}
