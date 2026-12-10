import { SITE_LOCALE, SITE_LOCALES } from "../consts.ts";
import translations from "../data/translations.json";

/** A language's folder and short name: `en-CA` is `en`. */
export const languageCode = (locale: string) => locale.split("-")[0].toLowerCase();

/** The site has more than one language (docs/languages.md). */
export const multilingual = SITE_LOCALES.length > 1;

const normalize = (path: string) => `/${path.replace(/^\/+|\/+$/g, "")}`.replace(/^\/$/, "/");

/** The locale a page is written in, from its address: the first folder names it, else the site's own language. */
export function localeOf(pathname: string): string {
  const first = normalize(pathname).split("/")[1] || "";
  return SITE_LOCALES.slice(1).find((locale) => languageCode(locale) === first) || SITE_LOCALE;
}

/** The address of a page in the site's own language: its language's folder taken off. */
function basePath(pathname: string): string {
  const route = normalize(pathname);
  const code = languageCode(localeOf(route));
  if (localeOf(route) === SITE_LOCALE) return route;
  return normalize(route.slice(code.length + 1));
}

/** The address a page has in a language when it keeps the same name there. */
const inLanguage = (base: string, locale: string) =>
  locale === SITE_LOCALE ? base : normalize(`/${languageCode(locale)}${base === "/" ? "" : base}`);

/* The site's pages as files, for the pages that keep their name from one language to the other. A page made from a
   collection (`[slug].astro`) is not among them: it gives its other languages itself (the layout's `translations`). */
const routes = new Set(
  Object.keys(import.meta.glob("/src/pages/**/*.{astro,md,mdx}"))
    .filter((file) => !/\[/.test(file))
    .map((file) => normalize(file.replace(/^\/src\/pages/, "").replace(/\.(astro|mdx?)$/, "").replace(/(^|\/)index$/, ""))),
);

/** The same page in every language it exists in, by locale: the page itself, the pages of the same name in each other
 *  language's folder, the pairs of `src/data/translations.json` (pages whose names differ: `/a-propos` and `/en/about`),
 *  then what the page says itself (`own`, by language code or locale). Empty on a site of one language. */
export function alternatesOf(pathname: string, own: Record<string, string> = {}): Record<string, string> {
  if (!multilingual) return {};
  const route = normalize(pathname);
  const found: Record<string, string> = { [localeOf(route)]: route };
  const base = basePath(route);
  for (const locale of SITE_LOCALES) {
    const path = inLanguage(base, locale);
    if (!found[locale] && routes.has(path)) found[locale] = path;
  }
  const pair = (translations as Record<string, string>[]).find((set) => Object.values(set).map(normalize).includes(route));
  for (const [key, path] of Object.entries({ ...(pair || {}), ...own })) {
    const locale = SITE_LOCALES.find((l) => l === key || languageCode(l) === key.toLowerCase());
    if (locale && path) found[locale] = normalize(path);
  }
  return Object.keys(found).length > 1 ? found : {};
}

/** A language's home: `/` for the site's own, its folder for each other (`/en`). */
export const homeOf = (locale: string) => (locale === SITE_LOCALE ? "/" : `/${languageCode(locale)}`);

/** The suffix a field's twin takes in a language (docs/languages.md, Words in two languages): `En` for `en-CA`, so
 *  `bio` in the site's own language and `bioEn` in English. None in the site's own language. */
export const twinSuffix = (locale: string) => {
  const code = languageCode(locale);
  return locale === SITE_LOCALE ? "" : code.charAt(0).toUpperCase() + code.slice(1);
};

/** A field of an item or a list's item in a language (docs/languages.md): its twin in that language (`bioEn`) when it
 *  has words, else the field in the site's own language (`bio`). `field` is the key read, for `data-op-field`; `lang`
 *  is set only when the words are not the page's language, so the element says so (`<p lang={bio.lang}>`): screen
 *  readers read it right, and the build's SEO check lists it as a text not translated yet. */
export function pick(data: Record<string, unknown> | undefined, field: string, locale: string): { value: any; field: string; lang?: string } {
  const own = data?.[field];
  const key = `${field}${twinSuffix(locale)}`;
  const twin = key === field ? undefined : data?.[key];
  const filled = (v: unknown) => v !== undefined && v !== null && !(typeof v === "string" && !v.trim()) && !(Array.isArray(v) && !v.length);
  if (key !== field && filled(twin)) return { value: twin, field: key };
  if (key !== field && filled(own)) return { value: own, field, lang: SITE_LOCALE };
  return { value: own, field };
}

/* The site's shared words (src/data/words.json: the nav, the footer, the buttons, a form's labels), a set by language
   code. A word missing in a language falls back to the site's own; the build's SEO check lists it. */
const dictionaries = import.meta.glob<Record<string, Record<string, string>>>("/src/data/words.json", { eager: true, import: "default" });
const dictionary: Record<string, Record<string, string>> = Object.values(dictionaries)[0] || {};

/** The site's shared words in a language (docs/languages.md): `words(locale).menu`. */
export function words(locale: string): Record<string, string> {
  const own = dictionary[languageCode(SITE_LOCALE)] || Object.values(dictionary)[0] || {};
  return { ...own, ...(dictionary[languageCode(locale)] || {}) };
}
