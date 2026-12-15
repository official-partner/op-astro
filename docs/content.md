# Content: the collections, the lists and the live staging

Read before adding or changing a collection, a field, a list, or anything of the live staging. Where the content is edited: docs/sanity.md.

## Content: the collections and the live staging
- The client's content is in Sanity (docs/sanity.md): the words and pictures of each page, the block lists, the
  collections. Their files in the repository (`src/data/`, `src/content/`) are the shape the pages read, the seed and
  the fallback when no Sanity project is set. OP System's former « Contenu » (Astro's working copy, `listMarks`,
  `data-op-field`) is gone since Dec 12.
- A collection only where a CMS is needed (Sam, Oct 28): items with a page of their own (a template: a blog's
  articles, a project's case study) or the same items listed on several pages and managed as data. Everything else is
  a block of its page, never a collection: a section's cards, offers, values, prices, partners, logos, a team on one
  page: a list of its page (Lists as data, below), whose items the client adds, copies, moves and hides in Sanity, as
  a Webflow component's slots. Before adding a collection, say which page or pages show its items and why they need
  one; when in doubt, a block. A site redone from Webflow brings its CMS collections that have a template page as
  collections, and its static lists as blocks. A template's page gives the layout its `collection` (name, item,
  template), so OP System's list of pages holds its pages in the collection's template (docs/versions.md).
- A collection is one folder per collection in `src/content/<name>/`, one JSON file per item named by its slug,
  defined in `src/content.config.ts` (one `defineCollection` per collection, a `glob()` loader, a `z.object()` with a
  `.describe("…")` on each field), and said in `src/cms/model.mjs` (`COLLECTIONS`, its `route`) for Sanity.
- Fields: every one optional but the name (`name`, `title` or `question`). `visible: z.boolean().default(true)` hides
  an item everywhere; `draft: z.boolean().default(false)` keeps one on the staging only; `order: z.number().optional()`
  sorts them (an item without one comes last). `getItems` also reads `published`, `publie` or `shown`; `brouillon`;
  `ordre`, `position` or `rank` (`src/utils/content.ts`).
- A page reads a collection through `getItems("<name>")` and `getItem("<name>", id)` (`src/utils/content.ts`), never
  `getCollection`: the visible items, in their order, `{ id, data }`, from Sanity when the build reads it, else from
  the files. A picture field gives a `Picture`: `<Img {...img(data.photo)} alt="…" />`.
- The staging is live: Cloudflare's build of `review` (`WORKERS_CI_BRANCH`, or `OP_LIVE=1` by hand) renders every page
  but the 404 on demand in the Worker (`@astrojs/cloudflare`; `integrations/op-live.mjs`) and reads Sanity per request
  (docs/sanity.md). `main` and every other branch build static. The staging's pages carry the static files' headers
  (noindex always, the secure headers) and `Cache-Control: private, no-store` (src/middleware.ts).
- Check a change to this machinery: `npm run check`, `npm run build` (static) and `OP_LIVE=1 npm run build` (the Worker
  in `dist/server`).

## Lists as data (Nov 19; in Sanity since Dec 12)
- A block's list (a section's cards, offers, values, prices, partners, logos: everything that is not a collection)
  is kept in `src/data/<name>.json`, never in a .ts file nor in the page: `{ "items": [ { "id": "…", … } ] }`, each
  item with an `id` of its own (lowercase letters, digits, hyphens), its other keys plain values (a text, a number, a
  boolean, a list of words, a picture as its path under `src/assets/`). The words are the client's, in the file.
- The page reads the list through Sanity's reader, which gives the file's own shape: `import careFile from
  "@/data/care.json"`, `const care = await list("care", careFile)` (src/utils/cms.ts), then `care.items.map((it) => …)`
  in the page, each text shown from its item. Nothing else stands between the page and the data (Read as written).
  The reader gives each text set by the rules of its language (src/cms/typeset.mjs, docs/sanity.md): the page never
  sets words itself.
- The list is a document of `src/cms/model.mjs` (`LISTS`: its `type`, `file`, `title`, `item`, `pages`, `fields`), so
  the client changes its items in Sanity: docs/sanity.md, A page's words in Sanity. A page's own words go the same way
  (`src/data/page-<name>.json`, `PAGES`, `page()`).
- The check stands beside the data: `checkList(data, schema, file)` in the page's frontmatter
  (src/utils/data-list.ts), a zod schema per list (a picture: `pictureSource`), so a wrong entry stops the build and
  says which. A picture through `picture(path, file)` where it is shown, optimised as any import, Sanity's too.
- Never rename an item's `id` without a reason: it is its key in Sanity.
- A list shown on several pages is one list (one file, one document): show it through one component.

## Read as written (Dec 1; Sam: « remanier la façon qu'on construit nos sites pour que la méthode de Stacki fonctionne »)
OP System follows a text a page shows back to the one string that holds it, by its path through the code (the
engine's tracing, Stacki's own), never by looking for the same words: two items that say the same thing are not
confused, and a sentence of the menu is not taken for the same sentence of a page. It follows what is written
plainly, and stops at what is computed. So, wherever words the team or the client may change are shown:
- **Nothing between the page and the data.** A list is the data's own (`data.items.map(…)`, `menu.map(…)`), never
  one a helper returns (`listFrom(…)`, `itemsOf(…)`), never one made first (`const shown = menu.filter(…)`,
  `rows={items.map((it) => ({ label: it.a }))}`). A loop that shows some items reads the whole list and leaves the
  others out; a component that needs rows takes them as children the page writes (`Facts` and its `FactsRow`), not
  as objects built for it.
- **A loop names its item.** `items.map((item, i) => (`, then `item.title`: never its item taken apart in its head
  (`items.map(({ title, href }) => (`), which the tracing does not follow, and never a body that is a condition
  (`(button) => button.dialog ? (…) : (…)`): the condition goes inside a Fragment the loop gives back. Measured on
  Sani (Dec 2): 24 loops reshaped so, the built site the same file for file.
- **A loop with a body gives back markup.** `list.map((it) => { const x = …; return (<Fragment>{it.items && (…)}</Fragment>); })`:
  the test goes inside what the loop gives back, never around it (`return it.items && (…)` is not read as a loop).
- **No `?.map`.** A loop reads its list plainly, inside the test that says the list is there
  (`{it.items && it.items.map(…)}`).
- **No object written as a property's default.** `const { features = {} } = Astro.props` hides every property of
  the component from the tracing: take `features` as it comes and read it with `features?.[key]`. A word, a number,
  `[]` or a call as a default is fine.
- **A constant is read plainly.** `{COPY.banner.title}`, not `const { banner } = COPY` then `{banner.title}`: a
  name taken out of an imported constant in the frontmatter hides which string it is.
- **What belongs to an item is the item's own.** `entry.feature.title`, with `feature` written on the entry in the
  data (`feature: FEATURES.tennis`), never a value looked up by the item's key in another list
  (`features[entry.key]`).
- **A slot is rendered with `slotContent`** (src/utils/slots.ts), which keeps the source markers a staging is built
  with: a component that strips every comment of its slot hides from OP System which item of a list a text is in.
Measured on two sites (op-system's docs/engine/DECISIONS.md, Dec 1): the texts followed to their own string went
from 1,357 to 10,076 of 17,029 on one, with the built site the same file for file. Check a change of this kind with
`npm run compare`: it must change nothing a person sees.

## Rich titles (Dec 2; Sam: « le gras ou l'italique du texte riche, pas des spans »)
A title in two weights, or with an accent on a few words, is a rich text: its words in the title's text style, the
ones that stand out in `<strong>` (or `<em>`, for a second accent a design asks for). Never a span with a class, never
asterisks or another sign read by code: OP System's Edit opens such a title with a bar of bold and italic, the client
presses B on the words, and the engine writes it where the title is written (op-system's docs/engine/README.md).
- **What bold looks like is the system's.** A text style says it: `"strong": { "font-weight": "var(--primary-bold)" }`
  (or a colour, a family, `"em": { … }` for italic) in system/site.json, which `npm run system` writes as
  `--h2-strong-font-weight` and a rule for `<strong>` and `<b>` in that style (system/README.md). The title's own
  weight is the style's `font-weight`: the words a person did not make bold. Never a rule for `strong` in a
  component; a project class (`project.css`) only when one kind of title differs from its style everywhere.
- **The title is written on the page.** As the content of a `Heading` (`<Heading tag="h2">Depuis 1974, <strong>une
  référence</strong></Heading>`), or, when a section takes it as a property, given as HTML
  (`<SectionHead title="Depuis 1974, <strong>une référence</strong>" />`) and rendered with `set:html`
  (`<Heading><Fragment set:html={title} /></Heading>`): the one way OP System writes marks into a property, as
  Stacki's engine does (its `htmlPropsOf`). Never through a helper (`set:html={titleHtml(title)}`), and never from a
  data file or a collection: marks in data are the source's to edit, so the engine writes none there.
- **A title with no word in bold is the style alone**, and one all in bold has all its words in `<strong>`: what the
  person sees is what the bar says.
- Where the title is read as words (a page's `<title>`, an alt, a label, the search), its tags are taken off once, in
  one helper of the site, never typed twice.

## A list's rule (Nov 19; the app's plan, lot 3; Sam, Nov 18: « une liste se règle sur la page »)

A list of a collection's items says which ones it shows, in what order and how many in a rule, written in
`src/data/lists.json` under the list's name, never in the page's code. OP System's Options panel writes that file
itself (the app's lot 3: a commit « Edit: … (its rule) (OP) » on review).

```json
{ "lists": { "projets-accueil": {
  "collection": "projects",
  "shows": "some",
  "where": [{ "field": "wood", "op": "is", "value": ["Walnut", "White oak"] }, { "field": "year", "op": "after", "value": 2022 }],
  "order": [{ "by": "year", "dir": "desc" }, { "by": "title" }],
  "limit": 6, "start": 1, "out": [], "skipSelf": false
} } }
```

- `shows`: `all` (every visible item), `some` (those every condition of `where` keeps), `chosen` (the ids of `chosen`,
  in that order: picked by hand).
- `where`: a field, how (`is`, `not`, `after`, `before`, `has`, `set`, `unset`, `same`), a value. `is` and `not` take
  one value or several (one of them); a reference is its id; `after` and `before` read a number or a date; `has` looks
  in a text or a list of words; `same` takes no value: the items that share one with the page's own item (« Wood same
  as this project », Nov 24), nothing on a page that is no item's.
- `order`: the fields that sort, the first first, each `asc` (by default) or `desc`; the empty ones last. `"hand"`: the
  ids of `chosen` first, in their order, then the others as the collection has them (a card moved on the page).
  Nothing: the collection's own order (`order`, then the id).
- `limit` (at most; 0 or nothing: all), `start` (the first one shown, from 1), `out` (ids left aside), `skipSelf` (on
  an item's page, that item left out). A list on an item's own page writes the key, `true` or `false`: OP System's
  panel then offers « Leave out this page's own item »; a list elsewhere leaves the key out.

A page reads it with `listed("<name>", self?)` and marks it with `ruleMarks("<name>", self?)` (src/utils/lists.ts; on an
item's page both are given the item's id, and the list carries it as `data-op-rule-self`):
`data-op-list`, `data-op-source="astro:<collection>"`, `data-op-rule="src/data/lists.json"` and `data-op-rule-is`
(the rule as the build read it, JSON: what the app's Options panel shows and changes from), each item
`data-op-item={id}`. The bounds a layout has stay on the list (`data-op-min`, `data-op-max`). A name the file does not
have stops the build. The rule itself is src/utils/list-rule.ts, with nothing of Astro in it: `npm run test:rules`
after any change to it. A list with no rule reads its collection whole with `getItems`, as before.

site.json says the lists of a collection's items the pages show (`lists`: each one's name, collection, page and, when
it has one, its rule as built, and `items`, the ids it shows as built; integrations/op-system.mjs, read from the built pages, the team's own pages left out):
OP System reads it to say where an item shows (Contenu, « Shows in »).

## Sections: a page built in typed blocks (Nov 19; the app's plan, lot 4, its first part)
Not in Sanity's model yet (Dec 12): src/cms/model.mjs has no kind for a list of typed blocks. A site that needs a page
built in sections asks the team first; what follows is how the files hold one.

An item's page can be built in sections the client adds, fills, moves and removes: a field `sections`, a list of
blocks, each of a kind the site has. With rows of small cells (Rows, above), it is one of the two lists of objects a collection may hold (every other field
stays of the kinds Contenu edits). In `src/content.config.ts` the field is `z.array(z.discriminatedUnion("type", [ … ]))`,
each kind a `z.object` with:

- `type: z.literal("<kind>")`, what tells the kinds apart;
- `id: z.string()`, a slug of its own in the item (what the page marks, what a move or a change names);
- `name` (optional: the team's own name for the section, never on the site) and `hidden` (optional: left out of the
  page, kept in the item);
- its own fields, each with its `.describe("…")`; the object's `.describe("…")` is the kind's name where people pick it.

Each kind is a component of the site: `src/components/content/Sections.astro` draws an item's sections, a branch per
kind, and marks the list for OP System (`data-op-list="sections"`, `data-op-source="astro:<collection>/<item>#sections"`,
each section `data-op-item={id}` and `data-op-kind`, its fields `data-op-field`). A new kind is a z.object in the
schema and a branch there, with its sample on the components page. The starter's example is the collection `notes`
(a text, a quote, a visual), shown on the test page.

A kind may hold a picture (`image()`, the schema then written `({ image }) => z.object(…)`): the example's « visual »
(a picture, its alternative text, a caption). The static build resolves it as any picture of a collection (checked
Nov 20); on the live staging the pictures of an item are resolved wherever they are in its data
(src/utils/content.ts, `resolve`), which this sandbox could not run. The app's side: Contenu's field « Sections »
adds, names, fills, moves, hides and deletes sections, and Edit changes them on the page (op-system, docs/content.md,
Sections).
