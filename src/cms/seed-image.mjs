/* A picture of the seed (`_sanityAsset: "image@file:///…/src/assets/images/x.jpg"`) back to the path the site's files
   write (`images/x.jpg`, from `base`): the seed's check (scripts/sanity-seed.mjs --check) and the site's build on the
   seed (SANITY_SEED, src/utils/cms.ts) read the seed's pictures this way, before any is in Sanity. */
import path from "node:path";
import { fileURLToPath } from "node:url";

export function seedImage(value, base) {
  const ref = value?._sanityAsset;
  if (typeof ref !== "string") return undefined;
  const file = fileURLToPath(ref.replace(/^image@/, ""));
  return path.relative(base, file).split(path.sep).join("/");
}
