# The site's languages (Sam, Dec 7: the plan « OP bêta », Langues)
- A site of one language has nothing of this: no folder, no hreflang, no language link. Its language is
  `SITE_LOCALE` (src/consts.ts).
- More than one: `SITE_LOCALES` in src/consts.ts lists them, its own first (`["fr-CA", "en-CA"]`). Astro's routing
  takes them (astro.config.mjs `i18n`): the site's own language at the root, each other one in its folder, named
  for its language (`src/pages/en/`). Each page's `<html lang>` is its folder's language.
- A page in another language with the same name (`/contact` and `/en/contact`) is found by itself. Pages whose names
  differ are paired in `src/data/translations.json` (`[{ "fr": "/a-propos", "en": "/en/about" }]`); an item's page
  gives its others through the layout (`translations={{ en: `/en/projects/${id}` }}`).
- Every page names itself and its other languages for search engines (`<link rel="alternate" hreflang>`, written by
  BaseHead: Astro writes none), with `x-default` on the site's own language; the sitemap says them for the pages of the
  same name. A page kept out of search engines names none.
- The nav links to the same page in each other language, named in that language (« English »:
  src/components/global/LanguageLinks.astro); a page that has none in a language leads to that language's home.
- site.json gives `languages` (each one's `code` and `locale`) and, on each page, its `lang` and its `alternates`
  (the other languages' page ids). OP System's language menu reads them; a site of one language shows none.
