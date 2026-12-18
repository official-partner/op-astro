/* The staging's pictures (Dec 18, measured on B.CYCLE: « le site load très lentement »). The staging's pages are
   rendered per request on Cloudflare (integrations/op-live.mjs), where no picture can be resized (no Images binding):
   with the adapter's « passthrough », every picture went through the Worker at its full size, whatever the size of its
   place (B.CYCLE's home on a phone: 8.3 MB before the first scroll, 1.9 MB with this service). This service is the
   staging's only (astro.config.mjs, LIVE): it asks Sanity's image CDN for each picture at the size its place needs
   (`w`, `h`, `fit=crop`), in AVIF or WebP as the browser takes it (`auto=format`, JPEG for one that takes neither); a
   picture of the code (an import from src/assets/) is served as its file by Cloudflare's assets, without the Worker,
   so keep those light (WebP, at the frame's size). The static build (main) is unchanged: Sharp optimises every picture. */
import type { ExternalImageService, ImageTransform } from "astro";
import { baseService } from "astro/assets";
import { isESMImportedImage } from "astro/assets/utils";

const SANITY = "https://cdn.sanity.io/images/";
/* Img's qualities (src/components/media/Img.astro) as Sanity's, 0 to 100; none given is Sanity's own default, 75 */
const QUALITY: Record<string, number> = { low: 40, mid: 60, high: 75, max: 90 };

function sanity(src: string, options: ImageTransform): string {
  const url = new URL(src);
  url.searchParams.delete("fm");
  if (options.width) url.searchParams.set("w", String(options.width));
  if (options.width && options.height && options.fit !== "contain" && options.fit !== "inside") {
    url.searchParams.set("h", String(options.height));
    url.searchParams.set("fit", "crop");
    url.searchParams.set("crop", "center");
  } else {
    url.searchParams.set("fit", "max");
  }
  const q = typeof options.quality === "number" ? options.quality : QUALITY[options.quality ?? "high"];
  if (q) url.searchParams.set("q", String(q));
  url.searchParams.set("auto", "format");
  return url.toString();
}

const service: ExternalImageService = {
  ...baseService,
  getURL(options) {
    if (isESMImportedImage(options.src)) return options.src.src;
    if (options.src.startsWith(SANITY)) return sanity(options.src, options);
    return options.src;
  },
};

export default service;
