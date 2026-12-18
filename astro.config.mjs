// @ts-check
import { defineConfig, envField } from "astro/config";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import sitemap from "@astrojs/sitemap";
import { SITE_NAME, SITE_URL, SITE_LOCALE, SITE_LOCALES } from "./src/consts.ts";
import { isNoindexRoute } from "./src/utils/seo.ts";
import opSystem from "./integrations/op-system.mjs";
import opLive, { STATIC_DIR } from "./integrations/op-live.mjs";
import sanityPreview from "./integrations/sanity-preview.mjs";

// The staging (branch review) is rendered on demand by a Worker and reads Sanity per request (docs/sanity.md);
// main, and any build without it, stays static. OP_LIVE=1 or 0 decides; unset, Cloudflare's build of review is live.
const LIVE = process.env.OP_LIVE ? process.env.OP_LIVE === "1" : process.env.WORKERS_CI_BRANCH === "review";
const cloudflare = LIVE ? (await import("@astrojs/cloudflare")).default : null;
// The wireframes (/wf/, docs/wireframes.md) are built everywhere but on the live site: main once op.config.json says
// "live": true. Never in its sitemap, always noindex.
const BRANCH = process.env.WORKERS_CI_BRANCH || (() => { try { return execSync("git branch --show-current", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } })();
const WIREFRAMES = !(BRANCH === "main" && JSON.parse(readFileSync(new URL("./op.config.json", import.meta.url), "utf8")).live === true);
// The site's languages (docs/languages.md): Astro's routing, the site's own language at the root, each other one in
// its folder (en-CA's pages in src/pages/en/). One language: no i18n at all.
/** @param {string} locale */
const code = (locale) => locale.split("-")[0].toLowerCase();
/** @type {import("astro").AstroUserConfig["i18n"]} */
const i18n = SITE_LOCALES.length > 1
  ? {
      locales: SITE_LOCALES.map((locale) => ({ path: code(locale), codes: /** @type {[string]} */ ([locale]) })),
      defaultLocale: code(SITE_LOCALE),
      routing: { prefixDefaultLocale: false },
    }
  : undefined;

export default defineConfig({
  site: SITE_URL,
  // defineConfig types its locales from a literal list; the site's come from consts.ts, so the check takes them as given
  ...(i18n ? { i18n: /** @type {any} */ (i18n) } : {}),
  ...(cloudflare
    ? {
        // images: no Images binding on the staging, so nothing is resized there; Sanity's pictures are asked of its
        // image CDN at the size each place needs, the code's are their files (src/utils/staging-images.ts, Dec 18:
        // « passthrough » sent every picture at full size through the Worker). main optimizes them all at its build
        adapter: cloudflare({ imageService: "custom" }),
        // no sessions: no KV namespace to provision for the staging
        session: false,
        image: { domains: ["cdn.sanity.io"], service: { entrypoint: "./src/utils/staging-images.ts" } },
      }
    : { image: { domains: ["cdn.sanity.io"] } }),
  // the client's content (docs/sanity.md). « secret » is astro:env's runtime kind (a « public » server variable would
  // be written into the build); none reaches the browser
  env: {
    schema: {
      // Sanity (docs/sanity.md): the project and dataset are op.config.json's « sanity » (src/utils/sanity-config.ts);
      // these override them. The token only for a private dataset or the Studio's drafts, a secret, never in the
      // repository.
      SANITY_PROJECT_ID: envField.string({ context: "server", access: "public", optional: true }),
      SANITY_DATASET: envField.string({ context: "server", access: "public", optional: true }),
      SANITY_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
  integrations: [
    sitemap({
      // the sitemap says each page's other languages too (the same pairs as BaseHead's hreflang)
      ...(i18n ? { i18n: { defaultLocale: code(SITE_LOCALE), locales: Object.fromEntries(SITE_LOCALES.map((l) => [code(l), l])) } } : {}),
      filter: (page) => !isNoindexRoute(new URL(page).pathname) && !/^\/wf(\/|$)/.test(new URL(page).pathname),
    }),
    opLive({ live: LIVE }),
    // the Studio's draft mode, on the staging only (integrations/sanity-preview.mjs)
    sanityPreview({ live: LIVE }),
    // site.json for OP System, beside the pages (integrations/op-system.mjs)
    opSystem({ siteName: SITE_NAME, siteUrl: SITE_URL, locale: SITE_LOCALE, locales: SITE_LOCALES, pagesDir: LIVE ? STATIC_DIR : undefined }),
  ],
  vite: {
    // __OP_STAGING__: the staging's build and its inner static pass (the pages site.json lists): where a draft shows
    define: {
      __OP_LIVE__: JSON.stringify(LIVE),
      __OP_STAGING__: JSON.stringify(LIVE || process.env.OP_LIVE_INNER === "1"),
      __OP_WIREFRAMES__: JSON.stringify(WIREFRAMES),
      // the site has an SVG favicon (prebuild writes it before this config is read): BaseHead links it. Known here,
      // at the build, since the staging's Worker has no public/ folder to look in
      __OP_SVG_ICON__: JSON.stringify(existsSync(new URL("./public/favicon.svg", import.meta.url))),
    },
    build: { cssTarget: "safari15.4" },
  },
});
