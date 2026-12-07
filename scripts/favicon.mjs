// The site's icons (Official Partner, Oct 17, 2026; Dec 7, Sam: the mark on no ground), all drawn from one mark:
//   public/favicon.svg           the tab's icon: the mark alone, on no ground, filling its square
//   public/favicon.ico           the same as a 32 px PNG, transparent, for what cannot read an SVG
//   public/apple-touch-icon.png  180 px: the mark on the icon's ground (iOS fills a transparent icon with black and
//                                rounds the corners itself, so this one has a ground)
//   public/og-image.jpg          1200 × 630: the whole logo (src/assets/logo/logo.svg) on the brand's colour, until the
//                                site has its own (Sam, Dec 7: « ça peut être le full logo, sur les couleurs du brand »)
//
// The mark is src/assets/logo/mark.svg when the site has one (docs/look.md): an element of the logo (its first letter
// by default, that letter's own path cut out of the logo's SVG, never a letter set in a font), or a graphic element of
// the site the team chooses; in its colour, on no ground, in a square viewBox fitted to it. Until then it is the
// site's initial (SITE_NAME, src/consts.ts) in op.config.json's brandColor (OP's ink by default), the letter drawn in
// strokes as OP System draws its own mark (a ring, a stem and a bowl), so no font is needed to draw it.
// The touch icon's ground: op.config.json "iconGround", else ink or white, whichever stands out more against the
// mark. The share image: the logo (no logo yet: the mark, else the initial) on op.config.json "shareGround", else
// brandColor; a logo drawn in currentColor takes ink or white, whichever stands out more on that ground, and a logo
// whose colour hardly shows on it (contrast under 3) goes on ink or white instead. A tab bar is light or dark: where the mark almost vanishes on one (OKLab), the SVG gives it ink on
// a light tab, white on a dark one (prefers-color-scheme), and says so; "faviconLight" or "faviconDark" in
// op.config.json choose that colour instead (the mark's own colour there keeps it as it is).
//
//   node scripts/favicon.mjs               (npm run favicon) writes the icons; og-image.jpg only if it is missing or
//                                          was made here, never one made by hand
//   node scripts/favicon.mjs --if-missing  (prebuild) only what is missing, or what this script made from other
//                                          inputs (the name, the colour or the mark changed); never a file made by hand
//
// The initial is a placeholder, never the site's favicon (Sam, Dec 7: « pas prendre pour acquis que le favicon est
// final »): once the site has its logo or its design (src/assets/logo/logo.svg, or op.config.json "phase": "build"),
// every run says so until mark.svg is drawn and the icons are made again (docs/look.md).
import { readFile, writeFile, access } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => path.join(ROOT, ...p);
const PUBLIC = at("public");
const MARK = at("src", "assets", "logo", "mark.svg");
const LOGO = at("src", "assets", "logo", "logo.svg");
const INK = "#141413";
const WHITE = "#ffffff";
const VERSION = "2";
// the tab bars a favicon sits on (Chrome's light and dark), to say when a mark almost vanishes on one
const TAB_LIGHT = "#f1f3f4";
const TAB_DARK = "#202124";
// under this distance (OKLab) a mark almost vanishes on its tab: ink on a dark tab, a pale grey on a light one
const FAINT = 0.12;

const ifMissing = process.argv.includes("--if-missing");
const exists = (p) =>
  access(p).then(
    () => true,
    () => false,
  );
const read = (p) => readFile(p, "utf8").catch(() => "");

/* ------------------------------------------------------------------ the letters */
// Each letter on a 32-unit square: its strokes' centre lines, 3 thick, clipped to the cap height (9.25 to 22.75, as
// OP System's mark), so a diagonal ends flat on the line. Butt ends, mitred corners.
const GLYPHS = {
  A: "M10.2 24L16 9.25L21.8 24M12.5 18.25H19.5",
  B: "M11.5 9.25V22.75M11.5 10.75H17.25A2.625 2.625 0 0 1 17.25 16H11.5M11.5 16H17.75A2.625 2.625 0 0 1 17.75 21.25H11.5",
  C: "M20.1 12.4A5.25 5.25 0 1 0 20.1 19.6",
  D: "M11.5 9.25V22.75M11.5 10.75H15.25A5.25 5.25 0 0 1 15.25 21.25H11.5",
  E: "M21.25 10.75H11.5V21.25H21.25M11.5 16H19.75",
  F: "M21.25 10.75H11.5V22.75M11.5 16.25H19.75",
  G: "M20.1 12.4A5.25 5.25 0 1 0 21.25 16H16.5",
  H: "M11.5 9.25V22.75M20.5 9.25V22.75M11.5 16H20.5",
  I: "M16 9.25V22.75",
  J: "M19.5 9.25V17.5A3.75 3.75 0 0 1 12 17.5",
  K: "M11.5 9.25V22.75M21.9 8.2L11.5 17.6M15.2 14.25L22.6 23.6",
  L: "M11.5 9.25V21.25H21",
  M: "M10.75 23V10.25L16 17.75L21.25 10.25V23",
  N: "M11.5 23V9.75L20.5 22.25V9",
  O: "M21.25 16A5.25 5.25 0 1 1 10.75 16A5.25 5.25 0 1 1 21.25 16Z",
  P: "M12.875 9.25V22.75M12.875 10.75H15.875A3.25 3.25 0 0 1 15.875 17.25H12.875",
  Q: "M21.25 16A5.25 5.25 0 1 1 10.75 16A5.25 5.25 0 1 1 21.25 16ZM17.75 17.75L23 23",
  R: "M12 9.25V22.75M12 10.75H16A3 3 0 0 1 16 16.75H12M15.75 16.75L21.25 23.5",
  S: "M20.3 12.6C19.7 11.4 18.2 10.75 16 10.75C13.4 10.75 11.75 11.8 11.75 13.35C11.75 17.3 20.5 14.6 20.5 18.5C20.5 20.15 18.7 21.25 16 21.25C13.5 21.25 11.9 20.5 11.4 19.2",
  T: "M10.5 10.75H21.5M16 10.75V22.75",
  U: "M11.5 9.25V16.75A4.5 4.5 0 0 0 20.5 16.75V9.25",
  V: "M10.2 8L16 22.75L21.8 8",
  W: "M9.6 8.5L12.5 23.2L16 12.2L19.5 23.2L22.4 8.5",
  X: "M10.6 8.6L21.4 23.4M21.4 8.6L10.6 23.4",
  Y: "M10.5 8.6L16 16.4L21.5 8.6M16 16.4V22.75",
  Z: "M11 10.75H20.5L11.5 21.25H21",
  0: "M20.5 16A4.5 5.25 0 1 1 11.5 16A4.5 5.25 0 1 1 20.5 16Z",
  1: "M12.6 12.9L16.6 9.6V22.75",
  2: "M11.7 13.7C11.7 11.9 13.5 10.75 16 10.75C18.6 10.75 20.3 11.9 20.3 13.75C20.3 16.6 11.75 18.1 11.75 21.25H20.75",
  3: "M11.5 10.75H20L16 15.5C18.9 15.5 20.6 16.6 20.6 18.35C20.6 20.15 18.7 21.25 16.1 21.25C13.8 21.25 12.1 20.5 11.4 19.25",
  4: "M18.5 22.75V9.75L10.9 18.4H21.6",
  5: "M20.25 10.75H12.4L11.9 15.9C12.9 15.3 14.2 15 15.7 15C18.7 15 20.6 16.35 20.6 18.15C20.6 20.05 18.6 21.25 16 21.25C13.75 21.25 12.1 20.5 11.4 19.4",
  6: "M18.9 9.25L12.75 15.3M20 17.25A4 4 0 1 1 12 17.25A4 4 0 1 1 20 17.25Z",
  7: "M11 10.75H21L14.4 23",
  8: "M19.75 13.375A3.75 2.625 0 1 1 12.25 13.375A3.75 2.625 0 1 1 19.75 13.375ZM20.25 18.625A4.25 2.625 0 1 1 11.75 18.625A4.25 2.625 0 1 1 20.25 18.625Z",
  9: "M13.1 22.75L19.25 16.7M20 14.75A4 4 0 1 1 12 14.75A4 4 0 1 1 20 14.75Z",
};

/* the first letter or digit of a name, without its accent (« Écurie » gives E) */
export function initialOf(name) {
  const plain = String(name || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase();
  return (/[A-Z0-9]/.exec(plain) || [""])[0];
}

/* relative luminance and contrast (WCAG) */
const lum = (hex) => {
  const n = hex.replace("#", "");
  const full =
    n.length === 3
      ? n
          .split("")
          .map((c) => c + c)
          .join("")
      : n;
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
/* how far apart two colours look (OKLab: lightness and colour together, so a bright yellow shows on a light grey
   though their contrast of lightness is near 1) */
const oklab = (hex) => {
  const n = hex.replace("#", "");
  const full = n.length === 3 ? n.split("").map((c) => c + c).join("") : n;
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(full.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
export const apart = (a, b) => {
  const [x, y] = [oklab(a), oklab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};
/* the ground a colour stands out most on: OP's ink or white */
export const groundFor = (colour) =>
  contrast(colour, WHITE) >= contrast(colour, INK) ? WHITE : INK;
const isHex = (c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c || "");

/* the mark of a site with no logo yet: its initial in strokes, in the brand colour, on no ground; the square fitted to
   the letter's cap height (9.25 to 22.75 of OP's 32), so it fills the tab's icon */
export function initialArt(letter, colour) {
  const glyph = GLYPHS[letter]
    ? `<clipPath id="favicon-cap"><rect y="9.25" width="32" height="13.5"/></clipPath><path d="${GLYPHS[letter]}" fill="none" stroke="${colour}" stroke-width="3" clip-path="url(#favicon-cap)"/>`
    : `<circle cx="16" cy="16" r="4" fill="${colour}"/>`;
  return { viewBox: "8.75 8.75 14.5 14.5", inner: glyph, colour };
}

/* a mark.svg drawn for the site: its viewBox, what is inside its root, and its colour (its first fill or stroke) */
function fileArt(svg, fallback) {
  const open = /<svg\b[^>]*>/i.exec(svg);
  const close = svg.toLowerCase().lastIndexOf("</svg>");
  if (!open || close < 0)
    throw new Error("src/assets/logo/mark.svg is not an SVG");
  const attrs = open[0];
  const vb = /viewBox="([^"]+)"/i.exec(attrs);
  const w = /\swidth="([\d.]+)/i.exec(attrs),
    h = /\sheight="([\d.]+)/i.exec(attrs);
  const viewBox = vb ? vb[1] : w && h ? `0 0 ${w[1]} ${h[1]}` : "0 0 32 32";
  const inner = svg.slice(open.index + open[0].length, close).trim();
  const paint = /(?:fill|stroke)="(#[0-9a-f]{3,6})"/i.exec(inner);
  return {
    viewBox,
    inner,
    colour: paint ? paint[1].toLowerCase() : fallback,
    own: Boolean(paint),
  };
}

/* the mark as an SVG on no ground; on a light or a dark tab another colour when op.config.json asks for one; `size`
   gives it pixels, to be drawn */
function svgOf(
  art,
  { stamp = "", light = "", dark = "", size = 0, width = 0, height = 0 } = {},
) {
  // the rules hold inside the mark's own group only: a copy of this SVG set in a page (the loader's mark) styles
  // nothing else there
  const scheme = (name, c) =>
    c
      ? `@media (prefers-color-scheme: ${name}) { .favicon-tone [fill]:not([fill="none"]) { fill: ${c} } .favicon-tone [stroke]:not([stroke="none"]) { stroke: ${c} } }`
      : "";
  const toned = light || dark;
  const style = toned
    ? `<style>${scheme("light", light)}${scheme("dark", dark)}</style>`
    : "";
  const [w, h] = size ? [size, size] : [width, height];
  const box = w && h ? ` width="${w}" height="${h}"` : "";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${art.viewBox}"${box}>${stamp ? `<!-- favicon.mjs:${stamp} -->` : ""}${style}` +
    (toned ? `<g class="favicon-tone">${art.inner}</g>` : art.inner) +
    "</svg>\n"
  );
}

/* an ICO file holding one 32 px PNG */
function ico(png) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4); // an icon, one image
  head.writeUInt8(32, 6);
  head.writeUInt8(32, 7);
  head.writeUInt8(0, 8);
  head.writeUInt8(0, 9);
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
}

/* the art of the share image on its ground: the art in its own colour, or, drawn in currentColor or in no colour, in
   ink or white, whichever stands out on the ground; a colour of its own that hardly shows on the ground (contrast under
   3) moves it to ink or white, unless the team chose the ground */
function onShare(art, ground, chosen) {
  if (!art.own) {
    const paint = groundFor(ground);
    const inner = `<g fill="${paint}" color="${paint}">${art.inner.replace(/currentColor/gi, paint)}</g>`;
    return { art: { ...art, inner, colour: paint }, ground };
  }
  return {
    art,
    ground: !chosen && contrast(art.colour, ground) < 3 ? groundFor(art.colour) : ground,
  };
}

/* ------------------------------------------------------------------ the inputs */
async function inputs() {
  const conf = JSON.parse((await read(at("op.config.json"))) || "{}");
  const consts = await read(at("src", "consts.ts"));
  const name =
    (/SITE_NAME\s*=\s*(["'`])(.*?)\1/.exec(consts) || [])[2] || conf.name || "";
  const colour = isHex(conf.brandColor) ? conf.brandColor.toLowerCase() : INK;
  const markFile = (await exists(MARK)) ? await read(MARK) : "";
  const art = markFile
    ? fileArt(markFile, colour)
    : initialArt(initialOf(name), colour);
  const ground = isHex(conf.iconGround)
    ? conf.iconGround.toLowerCase()
    : groundFor(art.colour);
  // its colour on a light or a dark tab: the team's, else ink or white where its own almost vanishes
  const tone = (asked, tab, fallback) =>
    isHex(asked)
      ? asked.toLowerCase()
      : apart(art.colour, tab) < FAINT
        ? fallback
        : "";
  const light = tone(conf.faviconLight, TAB_LIGHT, INK);
  const dark = tone(conf.faviconDark, TAB_DARK, WHITE);
  // the share image: the whole logo on the brand's colour (or the team's shareGround)
  const logoFile = (await exists(LOGO)) ? await read(LOGO) : "";
  const chosen = isHex(conf.shareGround);
  const shareBase = chosen ? conf.shareGround.toLowerCase() : colour;
  const share = logoFile
    ? onShare(fileArt(logoFile, ""), shareBase, chosen)
    : markFile
      ? onShare(art, shareBase, chosen)
      : { art: initialArt(initialOf(name), groundFor(shareBase)), ground: shareBase };
  const auto = [
    !isHex(conf.faviconLight) && light ? `ink on light tabs` : "",
    !isHex(conf.faviconDark) && dark ? `white on dark tabs` : "",
  ].filter(Boolean);
  const key = createHash("sha1")
    .update(
      [
        VERSION,
        art.colour,
        ground,
        light,
        dark,
        art.viewBox,
        art.inner,
        share.ground,
        share.art.viewBox,
        share.art.inner,
      ].join("\n"),
    )
    .digest("hex")
    .slice(0, 12);
  return {
    art,
    ground,
    light,
    dark,
    key,
    site: conf.favicon === "site",
    auto,
    share,
    shareFrom: logoFile ? "the logo" : markFile ? "the mark" : "the initial",
    // the icons are still the initial while the site has its logo or its design: a new round is due
    placeholder: !markFile && (Boolean(logoFile) || conf.phase === "build"),
    from: markFile
      ? "src/assets/logo/mark.svg"
      : `« ${initialOf(name) || "·"} » in ${colour}`,
  };
}

async function main() {
  const {
    art,
    ground,
    light,
    dark,
    key,
    from,
    site,
    auto,
    share,
    shareFrom,
    placeholder,
  } = await inputs();
  let sharp = null;
  try {
    sharp = (await import("sharp")).default;
  } catch {
    sharp = null;
  }

  const file = (name) => path.join(PUBLIC, name);
  const current = await read(file("favicon.svg"));
  const stamp = (/favicon\.mjs:([0-9a-f]+)/.exec(current) || [])[1];
  // the current site's icons, kept (op.config.json "favicon": "site", written by OP System at a redo's setup:
  // op-system's worker/icons.js): favicon.ico, apple-touch-icon.png and favicon.svg are theirs, never written here,
  // even by npm run favicon; a missing favicon.svg stays missing (BaseHead links it only when it is there)
  const handMade = site || (Boolean(current) && !stamp);
  const stale = !site && (!current || (stamp && stamp !== key));
  const writes = [];

  // the tab's icon and its rasters: together, from the mark; a favicon.svg made by hand stays, its rasters drawn from it
  const keep = (ifMissing || site) && handMade;
  const all = !site && (!ifMissing || (stale && !handMade));
  if (all) {
    await writeFile(file("favicon.svg"), svgOf(art, { stamp: key, light, dark }));
    writes.push("favicon.svg");
  }

  // the mark drawn `size` px square, on no ground (a favicon.svg made by hand: that one)
  const raster = (size, svg = svgOf(art, { size })) =>
    sharp(Buffer.from(svg)).resize(size, size, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
  // the mark on the ground, `share` of the shorter side
  const onGround = async (w, h, share) => {
    const mark = await raster(Math.round(Math.min(w, h) * share))
      .png()
      .toBuffer();
    return sharp({
      create: { width: w, height: h, channels: 3, background: ground },
    }).composite([{ input: mark, gravity: "centre" }]);
  };
  if (!sharp) {
    console.warn(
      "favicon: sharp is not installed, so favicon.ico, apple-touch-icon.png and og-image.jpg were not written",
    );
  } else {
    if (all || (!site && !(await exists(file("favicon.ico"))))) {
      const png = keep
        ? await sharp(Buffer.from(current), { density: 300 })
            .resize(32, 32, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
            .png()
            .toBuffer()
        : await raster(32).png().toBuffer();
      await writeFile(file("favicon.ico"), ico(png));
      writes.push("favicon.ico");
    }
    if (all || (!site && !(await exists(file("apple-touch-icon.png"))))) {
      // iOS rounds the corners itself and fills what is transparent with black: the mark on its ground, in the
      // middle 60 % of the square
      await (await onGround(180, 180, 0.6))
        .removeAlpha()
        .png()
        .toFile(file("apple-touch-icon.png"));
      writes.push("apple-touch-icon.png");
    }
    // the picture a shared link shows: replaced only when it is missing or was made here (its description says so)
    const og = file("og-image.jpg");
    let ogOwn = false,
      ogKey = "";
    if (await exists(og)) {
      const { exif } = await sharp(og).metadata();
      const found = /favicon\.mjs:([0-9a-f]+)/.exec(
        exif ? exif.toString("latin1") : "",
      );
      ogOwn = Boolean(found);
      ogKey = found ? found[1] : "";
    }
    if (!(await exists(og)) || (ogOwn && (ogKey !== key || !ifMissing))) {
      // the logo in the middle, at most half the width and a third of the height (a square mark: 202 px)
      const [, , vw, vh] = share.art.viewBox.split(/[\s,]+/).map(Number);
      const scale = Math.min(600 / vw, 202 / vh);
      const [lw, lh] = [Math.round(vw * scale), Math.round(vh * scale)];
      const logo = await sharp(
        Buffer.from(svgOf(share.art, { width: lw, height: lh })),
      )
        .resize(lw, lh, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toBuffer();
      const card = await sharp({
        create: { width: 1200, height: 630, channels: 3, background: share.ground },
      })
        .composite([{ input: logo, gravity: "centre" }])
        .png()
        .toBuffer();
      await sharp(card)
        .jpeg({ quality: 90, mozjpeg: true })
        .withExif({ IFD0: { ImageDescription: `favicon.mjs:${key}` } })
        .toFile(og);
      writes.push(`og-image.jpg (${shareFrom} on ${share.ground})`);
    }
  }
  if (placeholder && !site && !handMade)
    console.warn(
      "favicon: the icons are still the site's initial, a placeholder, while the site has its logo or its design: draw src/assets/logo/mark.svg from the logo and run npm run favicon (docs/look.md)",
    );
  if (writes.length || !ifMissing)
    console.log(
      `favicon: ${writes.join(", ") || "nothing to write"} (${site ? 'the current site\'s icons kept: op.config.json favicon "site"' : `from ${from}, its ground ${ground}${keep ? "; favicon.svg made by hand, kept" : ""}`})` +
        (auto.length && !site
          ? `\nfavicon: the mark (${art.colour}) almost vanishes on a tab bar, so it is ${auto.join(" and ")} (op.config.json faviconLight, faviconDark choose another colour)`
          : ""),
    );
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(`favicon: ${error.message}`);
    process.exit(1);
  });
}
