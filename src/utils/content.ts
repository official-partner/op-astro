import { SITE_LOCALE, SITE_LOCALES } from "../consts.ts";
import { getCollection, type CollectionEntry, type CollectionKey } from "astro:content";
import { getImage, imageConfig } from "astro:assets";
import { isRemoteAllowed } from "astro/assets/utils";
import { collectionItems, typesetItem } from "./cms";
import { COLLECTIONS } from "../cms/model.mjs";

/* How a page reads a collection: getItems("team"), getItem("team", "lea"). The client's content in Sanity when the
   build reads it (src/utils/cms.ts, docs/sanity.md), else the committed files (src/content/). The same shape either
   way: { id, data }, only the visible items (`visible: false` hides one; `draft: true` keeps one on the staging only),
   in their `order` (an item without one last, then by id).
   A picture is an optimized image when its file is committed, else Sanity's ({ src, width, height }): give it to <Img>
   with img(). Any collection of src/content.config.ts works by its name, nothing to add. */

/** A picture: a committed image, or Sanity's. */
export type RemotePicture = { src: string; width?: number; height?: number };
export type Picture = ImageMetadata | RemotePicture;
/* an entry's data; a record when the site has no collection yet (the starter: Dec 1, its samples gone) */
type EntryData<C extends CollectionKey> = CollectionEntry<C> extends { data: infer D } ? D : Record<string, unknown>;
type Data<C extends CollectionKey> = {
  [K in keyof EntryData<C>]: EntryData<C>[K] extends ImageMetadata | undefined
    ? Picture | Extract<EntryData<C>[K], undefined>
    : EntryData<C>[K];
};
export type Item<C extends CollectionKey> = { id: string; data: Data<C> };

/* astro.config.mjs's define: true in a build of the staging (OP_LIVE) */
declare const __OP_LIVE__: boolean;
/** True on the staging's build (OP_LIVE): pages render on demand. */
export const LIVE: boolean = __OP_LIVE__;
/* astro.config.mjs's define: true in a build of the staging, its inner static pass too */
declare const __OP_STAGING__: boolean;
/** True where a draft shows: the staging, and `npm run dev`. False in the live site's build. */
export const STAGING: boolean = __OP_STAGING__ || import.meta.env.DEV;

/** <Img>'s src, width and height for a picture: `<Img {...img(data.photo)} alt="…" />`. With a size
    (`getImage(img(pose, { height: 1100 }))`), the side not given follows the picture's own proportions: a picture from
    Sanity carries its whole width and height, so one side changed alone would stretch it (Muze, Dec 16). */
export function img(
  picture: Picture,
  size: { width?: number; height?: number } = {},
): {
  src: ImageMetadata | string;
  width?: number;
  height?: number;
} {
  if ("format" in picture) return { src: picture, ...size };
  const { width, height } = picture;
  if (size.height && !size.width && width && height)
    return { src: picture.src, width: Math.round((size.height * width) / height), height: size.height };
  if (size.width && !size.height && width && height)
    return { src: picture.src, width: size.width, height: Math.round((size.width * height) / width) };
  return { src: picture.src, width, height, ...size };
}

/** An item's share image from one of its pictures: a JPEG 1200 wide at most, made at the build from a committed
    picture, or asked of Sanity's CDN at that size (never the PNG the build fetches to optimise: cms.ts, FETCHED). */
export async function sharePicture(picture: Picture | undefined): Promise<string | undefined> {
  if (!picture) return undefined;
  if ("format" in picture) return (await getImage({ src: picture, width: Math.min(1200, picture.width), format: "jpg" })).src;
  const url = new URL(picture.src);
  url.searchParams.delete("fm");
  url.searchParams.set("w", String(Math.min(1200, picture.width ?? 1200)));
  url.searchParams.set("fm", "jpg");
  return url.toString();
}

const committed = import.meta.glob<ImageMetadata>(
  [
    "/src/assets/content/**/*.{jpg,jpeg,png,webp,avif,gif,svg}",
    "/src/content/**/*.{jpg,jpeg,png,webp,avif,gif,svg}",
  ],
  { eager: true, import: "default" },
);

/* an item's picture: « ../../assets/content/team/lea-photo.webp », written from src/content/<collection>/,
   → its committed image; a URL or { src, width, height } → Sanity's picture, when the site may show it
   (image.domains). A path this build does not hold, or a host the site may not show, gives no picture rather than a
   broken one. */
function picture(collection: string, value: unknown): Picture | undefined {
  const remote =
    typeof value === "string" ? { src: value } : (value as RemotePicture);
  if (!remote || typeof remote.src !== "string" || !remote.src)
    return undefined;
  if (/^https?:\/\//.test(remote.src)) {
    if (isRemoteAllowed(remote.src, imageConfig)) return remote;
    console.warn(
      `[op] ${collection}: ${remote.src} is not on a host the site may show (image.domains)`,
    );
    return undefined;
  }
  const out: string[] = [];
  for (const p of `src/content/${collection}/${remote.src}`.split("/")) {
    if (p === "..") out.pop();
    else if (p && p !== ".") out.push(p);
  }
  const found = committed[`/${out.join("/")}`];
  if (!found)
    console.warn(`[op] ${collection}: ${remote.src} is not in this build yet`);
  return found;
}

/* An item shows unless it is hidden (`visible: false`: nowhere) or a draft (`draft: true`) outside the staging.
   OP System's « Draft » (Nov 12) keeps an item on the staging only, until someone sets it to « On the site »: the
   live site's build leaves it out of every list, and its own page with it.

   The first name of a list that holds a value of its kind counts (a site's older content may name them otherwise). */
const VISIBLE_NAMES = ["visible", "published", "publie", "shown"];
const DRAFT_NAMES = ["draft", "brouillon"];
const ORDER_NAMES = ["order", "ordre", "position", "rank"];
const firstOf = (data: object, names: string[], kind: "boolean" | "number") => {
  const d = data as Record<string, unknown>;
  for (const n of names) if (typeof d[n] === kind) return d[n];
  return undefined;
};
const shown = (e: { data: object }) =>
  firstOf(e.data, VISIBLE_NAMES, "boolean") !== false &&
  (STAGING || firstOf(e.data, DRAFT_NAMES, "boolean") !== true);
const orderOf = (e: { data: object }) => {
  const o = firstOf(e.data, ORDER_NAMES, "number");
  return typeof o === "number" && Number.isFinite(o) ? o : Infinity;
};
const byOrder = (
  a: { id: string; data: object },
  b: { id: string; data: object },
) => {
  const d = orderOf(a) - orderOf(b);
  return (Number.isNaN(d) ? 0 : d) || a.id.localeCompare(b.id);
};

async function files<C extends CollectionKey>(
  collection: C,
): Promise<Item<C>[]> {
  const entries = await getCollection(collection);
  return (entries as unknown as { id: string; data: unknown }[]).map((e) => ({ id: e.id, data: e.data as Data<C> }));
}

/** A collection's visible items, in their `order` (then by id). */
/* An item written once per language (docs/languages.md, Words in two languages): its `lang` field names its language
   (`en`), none is the site's own. */
const itemLocale = (data: unknown) => {
  const code = String((data as { lang?: unknown } | undefined)?.lang ?? "").toLowerCase();
  return SITE_LOCALES.find((l) => l.split("-")[0].toLowerCase() === code) || SITE_LOCALE;
};

/** A collection's visible items in their order. With a locale, on a collection whose items are written once per
 *  language (their `lang` field), that language's items only; a collection of one item for every language (its words in
 *  twin fields) gives them all. */
export async function getItems<C extends CollectionKey>(
  collection: C,
  locale?: string,
): Promise<Item<C>[]> {
  let items: Item<C>[] | undefined;
  // the client's content in Sanity (docs/sanity.md): its items, each picture resolved as the files' are
  const fromCms = await collectionItems(collection);
  if (fromCms) {
    const pictures = (COLLECTIONS as { collection: string; fields: { name: string; kind: string }[] }[])
      .find((c) => c.collection === collection)?.fields.filter((f) => f.kind === "img") ?? [];
    items = fromCms.map((e) => ({
      id: e.id,
      data: Object.fromEntries(
        Object.entries(e.data).map(([k, v]) => [k, pictures.some((f) => f.name === k) ? picture(collection, v) : v]),
      ) as Data<C>,
    }));
  }
  // each text field set by the rules of its language (src/cms/typeset.mjs), Sanity's items and the files' alike
  const all = (items ?? (await files(collection)))
    .map((i) => ({ id: i.id, data: typesetItem(collection, i.data) }))
    .filter(shown)
    .sort(byOrder);
  if (!locale || !all.some((i) => itemLocale(i.data) !== SITE_LOCALE)) return all;
  return all.filter((i) => itemLocale(i.data) === locale);
}

/** One visible item of a collection, or undefined. */
export async function getItem<C extends CollectionKey>(
  collection: C,
  id: string,
): Promise<Item<C> | undefined> {
  return (await getItems(collection)).find((i) => i.id === id);
}
