# The site's languages (Sam, Dec 7: the plan « OP bêta », Langues; Dec 10: the words in two languages)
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
  src/components/global/LanguageLinks.astro, given the layout's `translations`); a page that has none in a language
  leads to that language's home. The logo and « Home » lead to the page's own language's home (`homeOf`).
- site.json gives `languages` (each one's `code` and `locale`) and, on each page, its `lang` and its `alternates`
  (the other languages' page ids). OP System's language menu reads them, and its list of pages shows the pages of the
  language on screen; a site of one language shows none of it.

## Words in two languages (Dec 10)
Facts are written once, words once per language, and every word is read plainly in the page of its language (Read as
written, docs/content.md: OP System follows each text to its own string). Nothing is ever blank or in the wrong
language for a visitor: a list's word missing in a language stops the build and says which.

- A page: a file per language (`src/pages/a-propos.astro`, `src/pages/en/about.astro`). What it looks like lives in its
  sections (`src/components/section/`), which both files use: a change of layout is made once, in the section; the
  words are the props each file gives. Never a page that reads its words from a dictionary of its own.
- An item's page (a collection's `[slug].astro`): the template is a component (`src/components/content/`), and each
  language has its route file (`src/pages/journal/[slug].astro`, `src/pages/en/journal/[slug].astro`) giving it the
  item, the locale and `translations`. The item's slug is the same in every language.
- A collection's item, or an item of a block's list (`src/data/<name>.json`): its facts once (a photo, a price, an
  address, coordinates, a date), each field of words with a twin per other language, named with the language's code
  at its end in camelCase: `bio` in the site's own language, `bioEn` in English. In
  content.config.ts the twin is a field like any other, `.optional()`, its label naming the language (`bioEn:
  z.string().optional().describe("Bio (English)")`). A field of facts has no twin.
- The page of each language reads its own words plainly, as any word: the English page `text={item.textEn}`, the
  French one `text={item.text}`, never through a helper that picks one. Its `checkList` names the twins it reads
  (`textEn: text`), so a word not translated yet stops the build and says which item lacks it. A component shared by
  every language (the nav, the footer) takes its words from the page or from words.json.
- An item whose text is its body (a Markdown article) is written once per language, each its own item with a slug in
  its language (`mon-article`, `my-article`): the item in another language says it in two fields, `lang` (`en`; none is
  the site's own) and `pair` (the id of the same item in the site's own language), declared in the schema
  (`lang: z.string().optional().describe("Language")`, `pair: z.string().optional().describe("Same item in the site's
  language")`). A page reads its language's items with `getItems("journal", locale)`; the item's page gives the other
  through the layout's `translations`.
- The site's shared words (the nav, the footer, the buttons, a form's labels, « Skip to content »):
  `src/data/words.json`, a set per language code (`{ "fr": { "menu": "Menu" }, "en": { … } }`), read with
  `words(locale).menu`. A word missing in a language falls back to the site's own.
- A date, a number, a price: written in the page's language (`localeOf(Astro.url.pathname)`; `<FormattedDate>` does it
  by itself).
- The build's SEO check (scripts/seo.mjs) notes, never stopping a build: an element whose `lang` is not its page's
  (a quote left in its language, marked by hand) and each word of `words.json` missing in a language. Read them before
  a launch.

## A second language added (« Add a language » in OP System, a request to Claude)
1. `SITE_LOCALES` in src/consts.ts, the new one after the site's own.
2. `src/data/words.json`: its set, every word of the site's own language.
3. Each collection and list: the twin of each field of words, in the schema and in each item.
4. Each page of the site: its file in the language's folder, the same sections, its words translated, its lists read
   with their twins and checked with them. A page not translated yet is not made: OP System says « No page » for it,
   and the language link leads to that language's home. A page whose name changes: its pair in
   `src/data/translations.json`.
5. Each page's title and description, for Google, in the language (the SEO check fails on a page without them).
6. `npm run build`: the site.json line says the pages; the SEO notes list what is not translated yet.
