/** Site name. Appended to every page title and used as `og:site_name`. */
export const SITE_NAME = "Nouveau site";
/** Fallback meta description for pages that don't set their own. */
export const SITE_DESCRIPTION = "La description du site, en une ou deux phrases.";
import config from "../op.config.json";

/** Canonical origin. Resolves canonical URLs, social images, and the sitemap. The client's domain: op.config.json's
 * `domain`, which OP System's « Lancer le site » sets with `"live": true` (Oct 18, 2026). Until then, a stand-in. */
export const SITE_URL = config.domain ? `https://${config.domain}` : "https://example.com";
/** BCP 47 locale tag: the pages' `lang`, and how dates and numbers are written. */
export const SITE_LOCALE = "fr-CA";
/** Every language of the site, `SITE_LOCALE` first: its pages at the root, each other language's in its own folder,
 * named for its language (`en-CA`'s in `src/pages/en/`). One language: no folder, no hreflang, no language switch
 * (docs/languages.md). */
export const SITE_LOCALES: string[] = [SITE_LOCALE];
/** Routes excluded from search and the sitemap. Surrounding slashes are ignored. */
export const NOINDEX_ROUTES: string[] = ["/404", "/composantes"];
