/* A page's list kept as data (Nov 19; docs/content.md, Lists as data): the items of a block (a section's cards,
   offers, values, prices, partners) live in a JSON file of a fixed form, src/data/<name>.json,
   `{ "items": [ { "id": "…", … } ] }`, checked against a schema when the site is built: a wrong entry stops the build
   and never reaches the site. OP System writes that file itself when someone copies, deletes or moves an item on the
   canvas: no request, no wait. Not a collection: nothing of it is in src/content.config.ts, and Contenu does not
   list it. */
import type { ImageMetadata } from "astro";
import { getImage, imageConfig } from "astro:assets";
import { isRemoteAllowed } from "astro/assets/utils";
import { z } from "astro/zod";
import type { RemotePicture } from "./content.ts";

/** A data file's picture: its path under src/assets/ in the files, or Sanity's picture ({ src, width, height }) when
 *  the build reads Sanity (src/utils/cms.ts). */
export type Source = string | RemotePicture;

const pictures = import.meta.glob<ImageMetadata>("/src/assets/**/*.{jpg,jpeg,png,webp,avif,svg}", {
  eager: true,
  import: "default",
});

/** A picture of src/assets/ by its path from there (« photos/club.jpg »), as Astro's own import gives it: optimised
 *  like any other; or Sanity's picture as it comes, when its host is one the site may show (astro.config.mjs's
 *  image.domains). `file`: the data file that names it, for the error. Give it to <Img src={…}>. */
export function picture(path: string, file: string): ImageMetadata;
export function picture(path: Source, file: string): ImageMetadata | RemotePicture;
export function picture(path: Source, file: string): ImageMetadata | RemotePicture {
  if (typeof path !== "string") {
    if (path?.src && isRemoteAllowed(path.src, imageConfig)) return path;
    throw new Error(`${file}: the picture « ${path?.src} » is not on a host the site may show (image.domains)`);
  }
  const found = pictures[`/src/assets/${path.replace(/^\/+/, "")}`];
  if (!found) throw new Error(`${file}: no picture « ${path} » in src/assets/`);
  return found;
}

/** A data file's items checked where they are read: a wrong one stops the build and says which, and why; every item
 *  has an `id` of its own (letters, digits, hyphens), which the page puts on it as `data-op-item`. It gives nothing
 *  back: the page shows the file's own items (`data.items.map(…)`), read as they are written, so OP System follows
 *  each text shown to the string that holds it (docs/content.md, Lists as data). */
export function checkList<T extends { id: string }>(data: unknown, item: z.ZodType<T>, file: string): void {
  const read = z.object({ items: z.array(item) }).safeParse(data);
  if (!read.success) {
    const first = read.error.issues[0];
    throw new Error(`${file}: ${first.path.join(".")}: ${first.message}`);
  }
  const ids = read.data.items.map((it) => it.id);
  const twice = ids.find((id, i) => ids.indexOf(id) !== i);
  if (twice) throw new Error(`${file}: two items share the id « ${twice} »`);
}

/** A data file's picture in a list's check: a path under src/assets/, or Sanity's picture (src/utils/cms.ts). */
export const pictureSource = z.union([
  z.string(),
  z.object({ src: z.string(), width: z.number().optional(), height: z.number().optional() }),
]);

/** A page's share image (1200 wide, JPEG) from its picture: optimised at the build from the files, or asked of Sanity's
 *  CDN at that size when the picture is Sanity's. */
export async function shareImage(source: Source, file: string): Promise<{ src: string }> {
  const pic = picture(source, file);
  if ("format" in pic) return { src: (await getImage({ src: pic, width: 1200, format: "jpg" })).src };
  /* the address as it is, but the format the build fetches with (cms.ts, FETCHED): a share image is a JPEG */
  const url = new URL(pic.src);
  url.searchParams.delete("fm");
  url.searchParams.set("w", "1200");
  url.searchParams.set("fm", "jpg");
  return { src: url.toString() };
}
