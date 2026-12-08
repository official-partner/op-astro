# A page's name and its versions

## The page's name (Sam, Dec 7)
- OP System lists each page under a short name, one to three words (« À propos », a director's name), never its
  whole title for Google. The layout takes it: `<Layout title="…" name="À propos">`; an item's page gives its item's
  name (`name={data.name}`). It is written on `<html>` as `data-op-name`: the site does not use it, and it changes
  nothing a visitor or Google sees.
- Without one, site.json takes the title without the site's name, whatever separates them (`|`, `—`, `–`, `-`, `·`,
  `:`), then the page's address. A new page gets its name when it is made (OP's skill op-seo).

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
