# Content: the collections, Contenu and the live staging

Read before adding or changing a collection, a field, a list the team edits on the canvas, or anything of the live staging.

## Content: the collections, Contenu and the live staging
- A site's editable content is its Astro content collections: one folder per collection in `src/content/<name>/`, one
  file per item named by its slug (the item's id), JSON (Markdown when the item has a text of its own). OP System's
  « Contenu » edits them, and the team creates collections and fields there too: the app writes
  `src/content.config.ts` and the folders itself, through OP's GitHub App, on `review`.
- A collection only where a CMS is needed (Sam, Oct 28): items with a page of their own (a template: a blog's
  articles, a project's case study) or the same items listed on several pages and managed as data (questions shown on
  two pages). Everything else is a block of its page, never a collection: a section's cards, offers, values, prices,
  partners, logos, a team on one page. A block's list is written in the page or in a data file (`src/data/`) and
  marked for OP System's Modifier: `data-op-list="<name>"`, `data-op-source` the file it is written in (`page`, or
  `src/data/offers.ts`), `data-op-item` on each item (op-system's `docs/bridge.md`, Lists); the team and the client
  duplicate, delete and move its items on the canvas, as a Webflow component's slots, with no collection to create
  or link. Before adding a collection, say which page or pages show its items and why they need one; when in doubt,
  a block. A site redone from Webflow brings its CMS collections that have a template page as collections, and its
  static lists as blocks. A template's page gives the layout its `collection` (name, item, template), so OP System's
  list of pages holds its pages in the collection's template (docs/versions.md, A page's template).
- `src/content.config.ts` keeps the simple form the app reads and writes: one `defineCollection` per collection with a
  `glob()` loader, its `schema` a `z.object({ ... })` (or `({ image }) => z.object(...)` when it has a picture) with a
  `.describe("…")` on each field and on the object, `export const collections = { ... }`. Names are code (English
  camelCase), labels are words for people in the client's language. Nothing else goes in it: no helper, no exported
  schema, no import but `astro:content`, `astro/loaders`, `astro/zod`. The live machinery lives elsewhere and picks a
  collection up by itself.
- Fields: every one optional (`.optional()`) but the name (`name`, `title` or `question`: the item's title), and the
  slug is the file's name, so an item with a page always has both. `visible: z.boolean().default(true)` hides an item
  everywhere; `draft: z.boolean().default(false)` keeps one on the staging only (OP System's « Draft », Nov 12: the
  live site's build leaves it out of every list, its own page with it, until someone sets it to « On the site »;
  `npm run dev` shows it; site.json says `content.drafts` so the app offers the state); `order: z.number().optional()`
  sorts them (Contenu writes 1, 2, 3; an item without one comes last). A site that names them otherwise is read the
  same way by the app and by `getItems`: `visible`, `published`, `publie` or `shown`; `draft` or `brouillon`; `order`,
  `ordre`, `position` or `rank` (`src/utils/content.ts`, the same lists as op-system's worker, kept word for word:
  a name the app reads and the site does not would hide nothing).
- A formatted text (Contenu's « Formatted text »: a string field whose kind is `rich`) is the app's Markdown: titles,
  paragraphs, lists with bullets or numbers, a quote, bold, italic, a link, a line break. A page sets
  `richHtml(value, classes)` (`src/utils/rich.ts`) with `set:html` on the element that carries `data-op-field`, and
  gives the same classes to `data-op-rich={richMarks(classes)}` so a block made in Edit takes the same look
  (`{ h2: "text-style-h4", p: "text-style-main" }`: a text style of the system, never a rule of the component);
  `inlineRich(value)` is the same without blocks, for a text set in a line. It reads what the app writes and nothing
  more: anything else stays as written, as words, and a link goes to a page, the web, an email or a phone, never a
  script. Never another Markdown reader for these fields: the app's panel, its Edit and this file read one format
  (op-system's `docs/content.md`), and a change here is a change there.
- A page reads a collection through `getItems("<name>")` and `getItem("<name>", id)` (`src/utils/content.ts`), never
  `getCollection`: the visible items, in their order, `{ id, data }` the same way on every build. A picture field gives
  a `Picture`: pass it to `<Img {...img(data.photo)} alt="…" />`. A collection added to content.config.ts works by its
  name at once, on the files and on the staging, with nothing written anywhere else.
- A field shown in a page: `data-op-field="<field>"` on the element that holds its text; a field that may be empty (all
  but the name) inside `<When field="<field>" value={data.<field>} as="p" class="…">` (`src/components/system/When.astro`),
  which renders the element only when the value is there (a text not blank, a list not empty, a picture, a number, true)
  and marks it `data-op-when="<field>"` for OP's bridge; its `else` slot (marked `data-op-empty`) holds what shows in
  its place, when the layout needs one (a person's initials without a photo). A list of items is marked
  `data-op-list="<name>" data-op-source="astro:<name>"` and each item `data-op-item={id}` (op-system's `docs/bridge.md`, Lists).
  The starter holds no sample collection since Dec 1, 2026 (Sam: the `team` collection, its card and the page
  `test-contenu` were never used on a site and stayed behind): the first collection is the site's own.
- The staging is live: Cloudflare's build of `review` (`WORKERS_CI_BRANCH`, or `OP_LIVE=1` by hand) renders every page
  but the 404 on demand in the Worker (`@astrojs/cloudflare`, pinned to the release checked with the site's Astro; `integrations/op-live.mjs`),
  and `getItems` reads OP's working copy of each collection (`src/live.config.ts`, made from content.config.ts's own
  schemas; `src/utils/content-loader.ts`): `GET <OP_CONTENT_URL>?p=<project>&c=<collection>` with
  `Authorization: Bearer <OP_CONTENT_TOKEN>`, kept 2 s (`OP_CONTENT_TTL`), read again at once when the request names a
  newer version (`?op-v=<version>` or `x-op-content-version`, OP System after a save). An error, a timeout (1.5 s) or no
  `OP_CONTENT_URL`: OP's last good answer for ten minutes (`STALE`: a save made a moment ago stays on the page while
  OP is slow), then the committed files (a failure is remembered 5 s). A collection OP answers 404 for (one it holds
  no row of: the app cannot edit it) is the files' at once. An item the schema refuses: its committed file.
  A picture not committed yet is a URL in OP's storage, shown only from a host of `OP_STORAGE_ORIGINS` (build time,
  default `https://*.supabase.co`). `main` and every other branch build static, as before.
- What the staging reads is what is published (OP System, Oct 28): every change made in OP System's Contenu is a
  draft until someone presses « Publier » there, so the client's link never shows one. OP System's own frame shows the
  drafts: its proxy asks for each page with a header `x-op-draft` (a short proof OP signs for the project and the
  person looking); `src/middleware.ts` renders the page within it (`src/utils/draft.ts`, AsyncLocalStorage: the
  `nodejs_als` flag in wrangler.jsonc) and the loader hands it on with its read, keeping that answer apart, keyed by
  the proof. OP gives the drafts only for a good proof of someone who may change the content. Never read the header
  anywhere else, never put it in a page, a link or a cookie; a page that carries drafts is `no-store` like every page
  of the staging.
- The Worker's secrets on Cloudflare (Settings › Variables and Secrets, type Secret; they apply to the review
  preview): `OP_CONTENT_URL` (OP's content address) and `OP_CONTENT_TOKEN` (the project's read token, given by OP
  System). Optional variables: `OP_PROJECT` (default op.config.json's `id`), `OP_CONTENT_TTL` (ms). Never in the
  repository, op.config.json or `src/`. The staging's pages carry the static files' headers (noindex always, the secure
  headers) and `Cache-Control: private, no-store` (src/middleware.ts).
- Check a change to this machinery: `npm run check`, `npm run build` (static: the pages as before) and `OP_LIVE=1 npm
  run build` (the Worker in `dist/server`, site.json read from a static build in `.op-static`); to see the staging
  locally, `npx wrangler dev` after the live build, with `--var OP_CONTENT_URL:<a stand-in>`.
- A CMS (Sanity) only when the client must edit the site alone, decided with the team and logged in PROJECT.md.

## A colour picked in Contenu (Nov 20; the app's plan, lot 6)
- OP System's kind « Colour » is a text in the schema (`couleur: z.string().optional().describe("Couleur")`); its
  value is the name of one of the system's colour variables (« --brand-500 »), picked in the app among the colours of
  `system/site.json`, never a free value. The page writes it as a variable on the element, and the component's CSS
  reads that variable with a token as its fallback: `<article style={item.couleur ? `--card-accent: var(${item.couleur})`
  : undefined}>` and `border-color: var(--card-accent, var(--theme-border))`. Never the value as a class, and never a
  hex in the item. A colour removed from the system leaves the fallback showing.

## Several pictures in an order (Nov 20; the app's plan, lot 6)
- A gallery is a field `galerie: z.array(image()).optional().describe("Galerie")`: the item's file lists each picture
  by its path from the item (`../../assets/content/<collection>/x.jpg`), as a single picture's field does. OP System's
  Contenu shows them as a wall, adds, moves and removes them, and writes the list back as paths; a picture added there
  is committed as `src/assets/content/<collection>/<item>-<field>-<id>.<ext>`, and until then the live staging gets
  its address in OP's storage in the list, which `img()` takes as it takes a single picture's. The page reads the
  list in its order and gives each picture its alternative text from the item's own words.

## Rows: small cells, row after row (Nov 20; the app's plan, lot 6)
- Credits, a team by role, opening hours by day: a field `credits: z.array(z.object({ id: z.string(), role:
  z.string().describe("Rôle"), name: z.string().describe("Nom") })).optional().describe("Crédits")`. Each row has an
  id of its own (OP System's Contenu makes it, a short slug) and its cells, texts only, each with its French
  `.describe()`. Contenu shows a row as its cells side by side, adds, moves and removes rows, and writes the list
  back; a row with nothing in it is not kept. The page reads `row.role` and `row.name`, in the list's order, and gives
  each row `data-op-item={row.id}` when the list is marked for the Modifier. Never « Role : Name » on one line for a
  new field: a name with a colon in it would be split.

## Lists as data (Nov 19; Sam: « oui pour les deux »)
- A block's list (a section's cards, offers, values, prices, partners, logos: everything that is not a collection)
  is kept in `src/data/<name>.json`, never in a .ts file nor in the page: `{ "items": [ { "id": "…", … } ] }`, each
  item with an `id` of its own (lowercase letters, digits, hyphens), its other keys plain values (a text, a number, a
  boolean, a list of words, a picture as its path under `src/assets/`). The words are the client's, in the file.
- The page reads the file's own items, as they are written: `import data from "@/data/<name>.json"`, then
  `data.items.map((it) => …)` in the page, each text shown from its item (`{it.title}`, or given to a component,
  `<Card title={it.title} />`). Nothing stands between the page and the file (Read as written, below).
- The check stands beside the data: `checkList(data, schema, file)` in the page's frontmatter
  (src/utils/data-list.ts), a zod schema per list, so a wrong entry stops the build and says which. It gives
  nothing back. A picture through `picture(path, file)` where it is shown, optimised as any import. What is code
  stays code: a link built from another file, a component per kind, a default.
- The page marks it: `{...listMarks("<name>", "src/data/<name>.json")}` on the list, `data-op-item={item.id}` on each
  of its direct children (`data-op-min`, `data-op-max` as before).
- Why: OP System writes that file itself when someone copies, deletes or moves an item on the canvas (a commit
  « Edit: … (OP) » on review, a copy under the id `<id>-copy`): no request to Claude, no wait. A list written in a
  .ts file or in the page still works on the canvas, but each change waits for Claude. When a change touches such a
  list, move it to a data file in the same commit; `npm run compare` around the move (it must change nothing).
- A text of an item changed on the canvas is written in that item of the file (a copy's words too, right after the
  copy). An option of an item (`data-op-options` on the item or inside it) whose value is one of the item's keys
  names it, `"field": "<key>"` (a card's colour: `"field": "theme"`), and the app writes the choice there; an option
  without `field` waits for Claude. A page may show a part of a file (the first six): the others keep their place.
  A list inside an item (a plan's prices) is that item's own array under a key, each line an object with its `id`;
  its list on the page says its place, `data-op-source="src/data/<name>.json#<item id>.<key>"`, each line
  `data-op-item={line.id}`, and the app writes it in its item.
- Never rename an item's `id` without a reason: the app's saved changes name it.
- A list shown on several pages (the same file marked on each: the opening hours on two pages) is one list: site.json
  says each page that shows it (`dataLists`: its name, its file, its page; integrations/op-system.mjs, read from the
  built pages, the team's own pages left out), and OP System says so in Edit before anything is changed in it (Nov 24).
  Show it through one component (no copied block), as Atelier Nord's hours are.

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
