// @ts-check
import { defineConfig, envField } from "astro/config";
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import sitemap from "@astrojs/sitemap";
import { SITE_NAME, SITE_URL, SITE_LOCALE, SITE_LOCALES } from "./src/consts.ts";
import { isNoindexRoute } from "./src/utils/seo.ts";
import opSystem from "./integrations/op-system.mjs";
import opLive, { STATIC_DIR } from "./integrations/op-live.mjs";

// The staging (branch review) is rendered on demand by a Worker and reads OP's working copy of the collections;
// main, and any build without it, stays static. OP_LIVE=1 or 0 decides; unset, Cloudflare's build of review is live.
const LIVE = process.env.OP_LIVE ? process.env.OP_LIVE === "1" : process.env.WORKERS_CI_BRANCH === "review";
const cloudflare = LIVE ? (await import("@astrojs/cloudflare")).default : null;
// The wireframes (/wf/, docs/wireframes.md) are built everywhere but on the live site: main once op.config.json says
// "live": true. Never in its sitemap, always noindex.
const BRANCH = process.env.WORKERS_CI_BRANCH || (() => { try { return execSync("git branch --show-current", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } })();
const WIREFRAMES = !(BRANCH === "main" && JSON.parse(readFileSync(new URL("./op.config.json", import.meta.url), "utf8")).live === true);
// where OP keeps a picture added in Contenu until it is committed: the staging may show it (OP_STORAGE_ORIGINS, a
// comma-separated list of origins; by default OP's Supabase Storage)
const STORAGE = (process.env.OP_STORAGE_ORIGINS || "https://*.supabase.co").split(",").map((o) => {
  const u = new URL(o.trim().replace("*.", "wildcard."));
  return { protocol: u.protocol.slice(0, -1), hostname: u.hostname.replace(/^wildcard\./, "**."), ...(u.port ? { port: u.port } : {}) };
});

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
        // images: the build's own files as they are on the staging (no Images binding); main optimizes them
        adapter: cloudflare({ imageService: "passthrough" }),
        // no sessions: no KV namespace to provision for the staging
        session: false,
        image: { remotePatterns: STORAGE },
      }
    : {}),
  // OP's working copy, read by the staging at runtime (src/utils/content-loader.ts): OP_CONTENT_URL and OP_CONTENT_TOKEN
  // are the Worker's secrets (OP_PROJECT defaults to op.config.json's id, OP_CONTENT_TTL to 2 s). « secret » is
  // astro:env's runtime kind (a « public » server variable would be written into the build); none reaches the browser
  env: {
    schema: {
      OP_CONTENT_URL: envField.string({ context: "server", access: "secret", optional: true }),
      OP_PROJECT: envField.string({ context: "server", access: "secret", optional: true }),
      OP_CONTENT_TOKEN: envField.string({ context: "server", access: "secret", optional: true }),
      OP_CONTENT_TTL: envField.number({ context: "server", access: "secret", default: 2000 }),
    },
  },
  integrations: [
    sitemap({
      // the sitemap says each page's other languages too (the same pairs as BaseHead's hreflang)
      ...(i18n ? { i18n: { defaultLocale: code(SITE_LOCALE), locales: Object.fromEntries(SITE_LOCALES.map((l) => [code(l), l])) } } : {}),
      filter: (page) => !isNoindexRoute(new URL(page).pathname) && !/^\/wf(\/|$)/.test(new URL(page).pathname),
    }),
    opLive({ live: LIVE }),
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
