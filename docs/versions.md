# A page's name, its folder and its versions

## The page's name (Sam, Dec 7)
- OP System lists each page under a short name, one to three words (« À propos », a director's name), never its
  whole title for Google. The layout takes it: `<Layout title="…" name="À propos">`; an item's page gives its item's
  name (`name={data.name}`). It is written on `<html>` as `data-op-name`: the site does not use it, and it changes
  nothing a visitor or Google sees.
- Without one, the layout gives the page's own `title` (the one it passes, never `seoTitle`; a home apart: OP System
  says « Home »), and without a title site.json takes the title without the site's name, whatever separates them (`|`, `—`, `–`, `-`, `·`,
  `:`), then the page's address. A new page gets its name when it is made (OP's skill op-seo).

## A page's folder (Sam, Dec 10)
- Pages of one kind that are not the site's own pages (its forms, its embedded booking or account pages) are kept
  together in a folder of OP System's list of pages, for the team only: `<Layout title="…" name="Student rate"
  folder="Forms">`. It is written on `<html>` as `data-op-folder`; the page's address does not change (no folder in
  `src/pages/`, no `/forms/` in its URL), nor anything a visitor or Google sees.
- site.json gives it as the page's `folder`, the pages in a folder after the site's own pages. A word or two, in the
  studio's language for the team (« Forms », « Booking »); the same word on every page of the folder. When a site has
  three pages or more of one such kind, they get their folder when they are made.

## A page's template (Sam, Dec 10)
- A page made from a collection's item (`src/pages/<route>/[slug].astro`: a blog's article, a case study, an
  instructor) says so in its layout: `<Layout … collection={{ name: "articles", item: item.id, template: "Article" }}>`.
  It is written on `<html>` (`data-op-collection`, `data-op-collection-item`, `data-op-template`); nothing a visitor or
  Google sees changes.
- site.json gives the page's `collection` (the collection's name as Contenu has it) and `item` (the item's id), and the
  template's name for the team in the top-level `templates` ({ "articles": "Article" }). OP System's list of pages
  holds those pages in their collection's template, in its lavender, entered like a folder: never a `folder`, which is
  for pages written by hand (forms, embedded services), never loose pages at the list's first level. Without it the app
  can only guess the template from the page's address through Contenu, which the beta leaves out.

## A page's versions (Sam, Dec 7: the plan « OP bêta », Versions)
- A version tries something on a page (another hero, another animation) with the same layout and the same
  components: only the section tried differs. It is a page of its own in `src/pages/versions/`, named for its page
  and its letter (`versions/accueil-b.astro`), whose layout says what it is a version of:
  `<Layout title="Accueil" versionOf="/" version="Version B" idea="Le hero en vidéo plein écran.">`.
- Everything under `/versions/` stays out of search engines and the sitemap (src/utils/seo.ts), its canonical is its
  page's, and no menu links to it. site.json gives it right after its page, with `variantOf` (its page's id),
  `variant` (its label) and `idea`: OP System shows it in its page's folder, in the list of pages.
- Kept as the page (« Use as the main page »): its section goes into the page's own file, the version's file and its
  siblings go, in one commit on review. Deleted: its file goes. A version whose page is gone shows as a page.
