# The wireframes: /wf/

Read before making, adding to or correcting a wireframe, and before changing the kit. The method (the brief, the copy
deck, the marks, the report) is OP's skill `op-wireframes` (`get_skill`); this file is the code it points to. Where the
two differ on a field or a command, this file wins.

A wireframe places the content: what is on each page, in what order, what is still missing. It is real pages of the
site's repository under `/wf/`, built from data by one route and styled only by `src/styles/wireframe.css`. OP System
shows them in its Wireframes tab, with the site's comments, Edit and staging; they never go live.

## Where things are

| File | What |
| --- | --- |
| `system/wireframe.json` | the wireframes' values (colours, four text styles, spaces, sizes, radius, the fade), with a `version` |
| `scripts/system.mjs` | `npm run system` writes `src/styles/wireframe.css` from it (never by hand), as it writes base.css |
| `public/wf/` | Geist, 400 and 500 (SIL Open Font License, `OFL.txt`) |
| `src/layouts/WireframeLayout.astro` | wireframe.css only (never base.css or the site's theme), noindex, the bar, the page, the foot, the menu and the video view |
| `src/components/wireframe/` | the parts (`Wf*.astro`), `WfSections.astro` (one branch per type), `WfKit.astro` (/wf/kit), `wf.ts` (the one script) |
| `src/wireframe/schema.ts` | the shape of a page, a section, the map; `pending` |
| `src/wireframe/data.ts`, `fill.ts` | the map and the pages read and checked; a template filled from its item; facts |
| `src/pages/wf/[...page].astro` | the one route: every page of the map, every item of a template, the kit (once the map has a page) |
| `src/data/wf/site.json` | the map: pages, order, options, templates, the menu, the foot, the facts, the interface's words |
| `src/data/wf/<page>.json` | a page: `{ "items": [ section, … ] }` |
| `review/copy/` | the client's copy deck, the team's notes on it, the current site's content (README there) |
| `scripts/wf-*.mjs`, `scripts/lib/wf.mjs` | the four checks (below) |

`op.config.json` says where they live: `"wireframes": "wf"`.

## The system

One family (Geist), four text styles, one light theme, grey and one orange (`system/wireframe.json`; the canvas
kit's values, boards K to R of OP · Canevas, Nov 30). Each size has two ends, at the phone (390) and at the computer
(1440), and slides between them.

- Tokens: `--wf-ground`, `--wf-ink`, `--wf-quiet`, `--wf-line`, `--wf-hair`, `--wf-fill`, `--wf-pending` (the lorem's
  orange ground), `--wf-proposed` (the dotted underline's orange); `--wf-font`; `--wf-{title,body,strong,small}-{size,
  line,weight}`; `--wf-space-1` to `-9`; `--wf-section-space`, `--wf-head-gap`, `--wf-row-gap`, `--wf-control` (36 on
  a phone, 30 on a computer), `--wf-tile`, `--wf-tag`, `--wf-visual-full`, `--wf-line-width`, `--wf-mark-width`,
  `--wf-mark-offset`; `--wf-radius-box`, `-round`, `-tiny`; `--wf-fade` (250 ms, inside a page), `--wf-page-out`,
  `--wf-page-in`, `--wf-back-out`, `--wf-back-in`, `--wf-toast` (how long the toast stays), `--wf-ease`, `--wf-ease-in`; `--wf-layer-nav`, `--wf-layer-dialog`;
  `--wf-nav-height`.
- The grid (Dec 1, Sam: « tout aligné avec la grille »): the site's own, read from system/site.json (`layout`:
  columns, margin and gutter, on the site's `scale`), so a wireframe sits on the columns OP System's Grille draws.
  `--wf-columns` (4, 8, 12 at Lumos's 48rem and 64rem), `--wf-margin` (the page's sides; `--wf-page-pad` says the same),
  `--wf-gutter`, `--wf-head-span` (a section's head: 4, 6, 6 columns), `--wf-label-span` and `--wf-value-start` (a
  row's label: 2 columns), and the Grille's own names `--site-columns`, `--site-margin`, `--site-gutter`. Every part
  places itself on those columns: a section and its content, the cards (`--wf-span`: one a row on a phone, two on a
  tablet, `columns` a row on a computer; 5 and 7 go six a row), a row's label and value, a form's fields, the foot's
  groups (`span` in the map's footer, 2 by default; the brand over what is left). A part inside a part of the row says
  its columns (`--_cols`, a component's own count, as Lumos names it): a form over six with its facts over the five at the end, a column apart.
- Classes of the sheet: `.wf-text-title`, `.wf-text-body`, `.wf-text-strong`, `.wf-text-small` (the only type),
  `.wf-quiet`, `.wf-stack` (a column, close together), `.wf-acts` (a row of buttons or words), the marks
  `.wf-proposed`, `.wf-decide`, `.wf-write`, and `.wf-sr` (for a screen reader only).
- Never a value typed in a wireframe's file: `npm run rules` (wf-value) refuses a px, a colour or a duration in
  `src/components/wireframe`, `src/pages/wf`, `src/wireframe` and the layout, and a token that is not `--wf-*`. A part
  adapts to a project through its props and its variants (`is-*`), never a rule of the project; a variant that is
  missing is added here, for every site, with its sample on /wf/kit.
- A change of the system is a change of `system/wireframe.json` (its `version` raised), then `npm run system`.

## The parts

| Part | Class | Given |
| --- | --- | --- |
| `WfBanner` | `.wf-banner` | the map's `banner`, over the bar on every page with the site's bar: a line and a link (a promotion turned on and off) |
| `WfNav` | `.wf-nav`, `.is-sticky` | the bar: logo, the map's `nav.button`, Menu; or Logo and Close (`bar: "close"`) |
| `WfMenu` | `#wf-menu` | the map's `menu`: groups of links at the title's size, a line of contact |
| `WfFooter` | `.wf-footer`, `.wf-footer-signup` | the map's `footer`; its `signup` (a newsletter) on top, `#newsletter` |
| `WfDialog` | `.wf-dialog` | a full-screen `<dialog>` (the menu, the video view) |
| `WfPlayer` | `#wf-player` | the video view: filled from the card that plays it |
| `WfToast` | `#wf-toast`, `.wf-toast` | one line at the foot of the screen, written once in the layout: why a press did nothing (a link that leaves the site, a button or a form with nothing behind it; Sam, Dec 16) |
| `WfSection` | `.wf-section`, `-head`, `-body` | a section's head (label, title, texts, buttons, filters) and its content |
| `WfButton` | `.wf-button`, `.is-line` | a button: to a page, a section, a fact, back; or a copy; with nothing behind it, a press says so (the toast) |
| `WfLink` | `.wf-link` | a link in words |
| `WfVisual` | `.wf-visual`, `.is-tall`, `.is-square`, `.is-full` | what a picture will show, in words |
| `WfGrid` | `.wf-grid`, `.is-1` to `.is-7`, `.is-tiles`, `.is-logos` | columns on a computer; one on a phone, two on a tablet (tiles: two, three) |
| `WfCard` | `.wf-card`, `.is-box`, `.is-lead` | a card (fields below) |
| `WfTile` | `.wf-tile` | a logo or a badge, with a card's lines when it has them |
| `WfQuote` | `.wf-quote` | a quote, a name, a role; alone in its section, at the title's size |
| `WfRows` | `.wf-rows`, `.wf-row` | label and value, row under row |
| `WfStat` | `.wf-stat` | a number and what it counts |
| `WfTags` | `.wf-tags`, `.wf-tag` | a few words as tags |
| `WfFilters` | (`.wf-acts` of `.wf-button`) | All, then each group; keeps `?group=` |
| `WfPager` | (a `WfGrid` of two cards) | the way on |
| `WfForm` | `.wf-form`, `.wf-field`, `.wf-box`, `.wf-form-sent` | the fields and the button; sends nothing. Its button shows its confirmation (`sent`) in the form's own place (Sam, Dec 16), or leads to its `to` (a cart's drawer), or says nothing happens (the toast) |
| `WfText` | | any text with its state |

## The data

### A page

`src/data/wf/<id>.json` is `{ "items": [ section, … ] }`: the sections in their order (OP's Edit writes this file: a
section copied, moved, deleted). Each section has an `id` (lowercase, digits, hyphens: its anchor, `#id`) and a `type`,
then the head every type has:

| Field | What |
| --- | --- |
| `label` | a small word over the title (« 01 · Events », « Contact ») |
| `title` | the section's title (the page's first is its h1) |
| `text` | paragraphs: a list of texts |
| `buttons` | `[{ "text", "to", "line", "copy", "pending" }]` |
| `filters` | `[{ "id", "text", "group" }]`: All has no group |
| `group` | the filters' group this section belongs to |
| `name`, `hidden` | the team's own name (never on the page), left out of the page |
| `pending` | the state of the fields that are not final (below) |

The cards of a section are a list inside it, `items`, each with its own `id`: OP's Edit marks it
`data-op-source="src/data/wf/<page>.json#<section id>.items"` (a list inside an item, op-system's docs/bridge.md), so
a card is copied, moved and deleted in its section's own list. Rows are `rows`, a form's fields `fields`, the same way.

### The types

| Type | Shows | Its own fields | Drawn with |
| --- | --- | --- | --- |
| `opening` | the head, then a large picture | `visual`, `shape` (`full`, `wide`, `tall`) | `WfSection`, `WfVisual` |
| `text` | the head alone | | `WfSection` |
| `index` | outlined cards that lead to the page's sections | `items` (cards), `columns`, or `list` | `WfGrid`, `WfCard is-box` |
| `work` | cards of projects | `items` or `list` (+ `card`), `columns` (3) | `WfGrid`, `WfCard` |
| `people` | cards of people | `items` or `list` (+ `card`), `columns` (4) | `WfGrid`, `WfCard` |
| `tiles` | logos, or badges with their lines | `items` (`text`, `label`, `name`, `quiet`), `columns` (6), `logos` | `WfGrid is-tiles`, `WfTile` |
| `quotes` | quotes | `items` (`quote`, `name`, `role`), `columns` | `WfGrid`, `WfQuote` |
| `contact` | the head (the email as its title), then rows | `rows` | `WfSection`, `WfRows` |
| `pager` | the way on, two cards | `items` (`label`, `name`, `to`), `neighbours` on a template | `WfPager` |
| `stats` | numbers, then rows | `items` (`value`, `label`), `rows`, `columns` | `WfGrid`, `WfStat`, `WfRows` |
| `details` | rows (the ask, the credits) | `rows` | `WfRows` |
| `tags` | a few words | `items` (`text`) | `WfTags` |
| `form` | a form, and rows beside it | `fields`, `submit`, `sent` (its confirmation: `{ "title", "text": [texts], "buttons", "pending" }`), `to` (a button that leads elsewhere instead: Add to cart, the cart's drawer), `rows` | `WfForm`, `WfRows` |

A card: `id`, `visual` (what its picture shows; none without it), `shape` (`wide`, `tall`, `square`), `label`,
`name`, `sub` (a small line under the name), `quiet` (a line in the quiet colour), `text` (a line in the ink), `link`
(`{ "text", "to" }`), `button`, `to` (the whole card leads there), `play` (`{ "title", "kind", "by", "byTo" }`: it opens
the video view), `groups` (the filters' groups), `pending`.

A field of a form: `id`, `label`, `kind` (`text`, `email`, `phone`, `date`, `area`, `choice`), `options`
(`[{ "id", "text" }]` for a choice), `half` (two side by side on a computer). A choice is picked from the address:
`?<field id>=<option id>` (`/wf/contact?service=events`).

A form's confirmation is never a page or a popup of its own (Sam, Dec 16: « ça pourrait juste être un truc qui vit dans le
formulaire… ça switch pour montrer la réception »): it is the form's `sent`, shown in the form's place when its button is
pressed, the section's head and its rows staying. `?sent=<the form's section id>` in the address shows it at once
(`/wf/catering?sent=request`; the foot's signup is `newsletter`): the link to give when the confirmation is what is
looked at or commented.

A type is added only when none of these carries the content (the skill's step 4), here, for every site: its
`z.object` in schema.ts, its branch in WfSections.astro, its sample on /wf/kit, its row in this table.

### Addresses: `to`

`/wf/…` a page (`/wf/` the home), `#id` or `/wf/about#team` a section, `@email` or `@phone` a fact (mailto:, tel:),
`back` (Close: the exact place you came from, the home when you came from nowhere in the wireframes), `https://…`.

A link that leaves the site (`https://…`, or a fact that holds one: an ordering platform, a social network) is written
with its real address and never followed from a wireframe (Sam, Dec 16: in OP System it broke the page shown): a press
shows the toast, « This link leaves the site: order.example.com ». A button with no `to` and a form with neither `sent`
nor `to` say « Nothing happens here in the wireframes. ». Both lines are interface words (`outside`, with `{host}`, and
`nothing` in the map's `words`). mailto: and tel: open as they do on the site.

### Facts

One place per fact (an email, a phone, an address): the map's `facts`. A text or a value elsewhere names it, whole:
`"title": "@email"`, `"value": "@address"`, `"copy": "@email"`. `npm run rules` (fact-twice) refuses the same email,
phone or postal code in two files.

### Pending: the two marks

`pending` maps a field to its state, on the object that holds the field: its key is the field's name (`"title"`), or
`<name>.<n>` for the nth text of a list (`"text.1"`). A field that is final is not in it.

```json
{ "id": "events", "type": "work", "title": "Events that don't feel like events.", "text": ["Corporate, live…"],
  "pending": { "title": "proposed" },
  "items": [{ "id": "fil-la", "name": "FIL LA", "text": "Lorem ipsum dolor sit amet.", "pending": { "name": "decide", "text": "write" } }] }
```

| State | What | Mark |
| --- | --- | --- |
| (none) | final: the client's words, the current site's, a teammate's note, the interface's | none |
| `proposed` | ours: written or reshaped | `.wf-proposed`: a dotted underline in the waiting orange, the words in ink |
| `decide` | the deck leaves it open: its candidates, in its words | `.wf-decide`: dotted, like a proposal |
| `write` | the client writes it: lorem at the length it will have | `.wf-write`: the orange ground, the words in ink, buttons included |

Two marks only (Sam, Nov 30, the canvas's Q1): the orange ground for lorem alone. Each marked text carries
`data-wf-state` in the page. OP's Edit takes a field out of `pending` when someone changes its text (OP System,
wireframe phase 3); when the team approves a page, its `proposed` fields become final. A collection's item carries
its own `pending`, the same map.

### The map: `src/data/wf/site.json`

| Key | What |
| --- | --- |
| `lang` | the wireframes' language |
| `logo` | what the bar's logo place says (« Logo ») |
| `facts` | `{ "email": …, "phone": …, "address": … }` |
| `words` | the interface's words in the site's language: `menu`, `close`, `all`, `video`… (English by default) |
| `nav.button` | the bar's full button (Start a project) |
| `banner` | `{ "text", "link": { "text", "to" }, "pending" }`: a line over the bar on the pages with the site's bar (a promotion); none when left out |
| `pages` | `[{ "id", "path", "title", "option", "bar", "footer", "folder", "button" }]`, in the map's order. `path` is under /wf/ (`""` the home); `option`: the id of the page it is an option of (`/wf/home-b`, grouped under `home`); `bar`: `site` (logo, button, Menu) or `close` (Logo and Close: a short stop such as Contact); `footer`: `false` to leave it out; `folder`: its folder in OP System's list of wireframes (« Shop », « Legal »: the pages of one part of the site kept together, each under its own short name, « Cart » and never « Shop: cart »; the address does not change; Sam, Dec 16); `button`: the bar's full button on that page, in place of `nav.button` (a shop's Cart) |
| `templates` | `[{ "id", "collection", "path", "title", "bar", "footer", "button" }]`: one page per item of the collection, `/wf/<path>/<slug>`, from `src/data/wf/<id>.json`; `title` with `{field}` |
| `cards` | `{ "<collection>": { mapping } }`: how an item of a collection is made a card when a section lists it |
| `menu` | `{ "groups": [{ "id", "label", "links": [{ "id", "text", "to" }] }], "line": [ links ] }` |
| `footer` | `{ "brand": [texts], "columns": [ groups ], "note": text, "signup": { "title", "text": [texts], "label", "submit", "sent", "pending" } }`: `signup` a newsletter on every page's foot, its `sent` the thank-you shown in its place (Dec 16) |

A link of the menu or the foot without `to` is a text (a social network whose address nobody gave yet).

## Collections: templates and lists

A collection only for what has a page of its own and several items (docs/content.md); its items are created with the
wireframe, in the same collection the site will read, and carry their own `pending`.

- **A template** (`templates` in the map) is a page file like any other, whose texts name the item's fields:
  `"title": "{name}"`, `"label": "{client} · via {agency} · {category}"`. A part between « · » keeps only when its
  fields are there (no agency: no « via »). A text that names one field takes that field's state from the item's
  `pending`; several, the strongest (write, then decide, then proposed). `"text": "{bio}"` gives one paragraph per
  line of the field. `{field|slug}` makes an address of it (`/wf/#{service|slug}`). A choice:
  `{ "if": "reel", "then": "Reel", "else": "Portrait" }`. A list of the item's own rows: `"items": "{projects}"` with a
  `"card"` mapping (`{ "name": "{client}", "sub": "{title}" }`), each row's fields over the item's.
- **A pager** on a template: `"neighbours": { "by": "<field>" }` gives `{previous.<field>}` and `{next.<field>}`
  (`{next.slug}`), among the items that share that field (all of them without `by`), in the collection's order, the
  last leading back to the first. A card with no neighbour (an item alone) is left out.
- **A list of a collection's items** on a page: `"list": "<rule>"`, the rule in `src/data/lists.json` (docs/content.md,
  A list's rule: which items, in what order, how many), each item made a card by the section's `card` or the map's
  `cards.<collection>`, `{slug}` its id. Never a filter or a sort in a page. The list carries `ruleMarks` and each
  card `data-op-item={slug}`, as the site's lists do.
- A section that ends with nothing in it is left out (a project with no numbers has no numbers section).
- On a template's page, Edit's texts come from the item (`src/content/<collection>/<slug>.json`): its lists carry no
  mark of the page file. `<html data-wf-template data-wf-collection data-wf-item>` says which item it is.

## Motion and paths

One movement, the fade; the care goes to the paths. The browser's own scroll, no Lenis.

- Inside OP System's frame the app fades the stage between two pages, so the wireframes give no page fade of their
  own there (the layout's head script skips the transition on `pageswap` and `pagereveal` when the page is framed;
  Sam, Dec 16: the two fades ran one under the other and the page left showed again). The fade below is the staging's,
  opened on its own.
- A change of page: the browser's cross-document transitions (`@view-transition { navigation: auto; }` in
  wireframe.css). No router: each page is a real page, back brings back its scroll by itself, a new page opens at its
  top. The page fades out, then the next fades in (`--wf-page-out` on `--wf-ease-in`, then `--wf-page-in`; Dec 1, Sam:
  « qu'on le voie un peu plus »), not a cross-fade. The bar holds still (`view-transition-name: wf-nav`). A browser
  without them changes page with no fade; nothing breaks.
- The menu and the video view: full-screen `<dialog>`s written once in the layout. The page stays under them: closing
  (Close, Escape) leaves you where you were, the focus back on what opened them; the page does not scroll behind them.
  They fade in and out in CSS (`@starting-style`, `allow-discrete`).
- A link to a section lands it under the bar (`scroll-margin-top: var(--wf-nav-height)` on every `[id]` of the page);
  smooth only when motion is welcome.
- A menu link to the page you are on closes the menu and goes to its section (wf.ts).
- Close on a page with `bar: "close"` goes back to the last page of the tab that was not a short stop, at the place it
  was left, with no scroll seen (Dec 1, Sam): WireframeLayout's head script keeps each page's place as it is left
  (`pageswap`, `pagehide`) and the last such page (`wf-from`, sessionStorage); the page reached by Close waits to be
  read whole (`rel=expect` on `#wf-end`), takes its place back before its first frame and again once its type is in,
  and fades slower (the view transition's type `wf-back`: `--wf-back-out`, `--wf-back-in`). The home when nothing is
  behind. A whole address, not /wf/ alone: in OP System's frame the pages sit under the proxy's path.
- A form's button shows its confirmation in the form's place, in a fade (`.is-sent` on the form, its `[data-wf-sent]`
  shown); nothing leaves the page.
- The toast (`#wf-toast`, a popover: over the menu and the video view too) fades as they do and goes by itself after
  `--wf-toast`.
- A filter keeps what carries its group (`data-wf-group`, a section's `group` or a card's `groups`), in a fade
  (`startViewTransition`, where there is one), the address keeps it (`?group=`), a reload reads it again.
- Less motion asked: `--wf-fade` is 0, no page fade, no smooth scroll (one rule each in wireframe.css).
- `wf.ts` runs in `onPage`, as every script of the starter. The site's finishing touches (op.config.json `loader`,
  `transition`, `smoothScroll`) never apply to the wireframes.

## Media: the real pictures and films

A wireframe shows places, never pictures. With **Media** on, each place shows what the site already has for it: a
picture, or a film's poster with a play mark; a place with nothing says « Missing » on the ground of what is still to
come. It is a way to see how far the content is, not a design.

- **Turning it on.** In OP System, the island's « Media » switch, on a wireframe (the bridge sets `data-op-media` on
  the page). Outside the app, `?media=1` on any wireframe's address keeps it on for the visit, `?media=0` turns it off.
- **The data.** One file, `src/data/wf-media.json`: a key and what it shows.
  `{ "work/fil-la": { "video": "https://vimeo.com/123456789" }, "team/kevin-saffer": { "image": "/wf-media/kevin.jpg" } }`.
  `image` is a file of `public/` or an address; `video` a Vimeo page or a video file; `poster` a picture for the film
  (a Vimeo film's is asked of Vimeo when none is given). The build stops on a file that does not follow
  `mediaFile` (src/wireframe/schema.ts).
- **The key.** Where a section or a card has a `visual`, `media` names its key: `"visual": "Team photo", "media":
  "about/team"`. A card made from a collection's item fills it as any text: `"media": "work/{slug}"`, so a film has one
  entry however many pages show it.
- **What does it.** `WfVisual` writes the entry on the place (`data-wf-image`, `data-wf-video`, `data-wf-poster`);
  `wf.ts` draws it when the mode comes on and takes it away when it goes. A film plays in its place when its poster is
  not inside a link; from a card that opens the video view, it plays there.

## Never live

- Every /wf/ page is `noindex`, and never in the sitemap (astro.config.mjs filters it out).
- The live site's build (branch `main` once op.config.json says `"live": true`) builds no /wf/ page
  (`__OP_WIREFRAMES__`, src/wireframe/data.ts `BUILT`) and integrations/op-system.mjs removes `dist/wf/` there.
- The site never links to its wireframes: `npm run rules` (wf-link).

## What OP System reads (site.json)

`project.phase` (op.config.json `phase`): `"wireframes"` while they are the work: OP System opens on the first wireframe and
its pages list shows the Wireframes tab first; `"build"` once the pages are designed: the wireframes become a folder of
the list. Change it in op.config.json when the design of the pages starts.

Each /wf/ page is in `pages`, its `group` « Wireframes », with no `seo`, and a `wireframe` object:

```json
{ "id": "wf-work-mastercard", "title": "Mastercard", "path": "wf/work/mastercard", "group": "Wireframes",
  "wireframe": { "kind": "item", "id": "work-item", "template": "work-item", "collection": "work", "item": "mastercard",
                 "source": "src/data/wf/work-item.json", "pending": { "proposed": 3, "decide": 0, "write": 1 } } }
```

- `kind`: `page` (a page of the map), `item` (a template's item). The kit (/wf/kit) is not in `pages`: it is the
  team's reference, never a page of the project (Sam, Dec 16), so OP System lists it nowhere; it opens by its address,
  kept in `wireframes.kit`.
- `id`: the data file's id (the template's, for an item); `option`: the page it is an option of; `folder`: its folder
  of the list (the map's page `folder`); `template`,
  `collection`, `item`: a template's item; `source`: the file its sections are written in.
- `pending`: how many texts of the page itself (its `<main>`) are proposed, to decide, to write.

And one `wireframes` object for the whole: `base` (`"wf"`), `version` (system/wireframe.json's), `order` (the map's
pages: `id`, `path`, `title`, `option`), `templates` (`id`, `collection`, `path`, `title`, `items`: the slugs built) and
`shared.pending` (what the menu and the foot wait for). The Web tab leaves out the pages that have `wireframe`.

## Checks

| Command | What | Fails on |
| --- | --- | --- |
| `npm run build` | every page checked against schema.ts (the file, the section, the field) | a page that does not follow it |
| `npm run rules` | wf-value, wf-link, system-file (wireframe.css), and the site's rules | a value typed, a link to /wf/ from the site |
| `npm run wf-copy` | every final text comes from review/copy/ or is an interface word | a text from nowhere |
| `npm run wf-links` | every link of /wf/ (pages, #sections, ?group=, ?field=, a film's director) | a link to nowhere |
| `npm run wf-flow` | the paths in a browser: page, back (2 px), menu, section under the bar, Close, filter and reload, video, a form's confirmation in its place, the toast (a link that leaves, a button with nothing), less motion | a path that does not hold |
| `npm run wf-pending` | what the client writes or decides, and what we propose, page by page (`--json`) | never |
| `npm run shot -- wf/<page> 1440 390` | the pages, at both widths: Read them | |

The interface's words wf-copy knows: the kit's list (scripts/wf-copy.mjs), the map's `words`, and PROJECT.md's
section « Wireframes: interface words » (one per line, or separated by commas).

## The kit on a site made before it

A site gets the kit when it has wireframes to make (never just to be up to date). Copy from op-astro, in a commit of
its own: `system/wireframe.json`, `scripts/system.mjs`, `scripts/rules.mjs`, `scripts/wf-*.mjs`, `scripts/lib/wf.mjs`,
`public/wf/`, `src/layouts/WireframeLayout.astro`, `src/components/wireframe/`, `src/wireframe/`,
`src/pages/wf/[...page].astro`, `integrations/op-system.mjs`, `docs/wireframes.md`, `review/copy/README.md`; then the
lines of `astro.config.mjs` (`WIREFRAMES`, the sitemap's filter, `__OP_WIREFRAMES__`), `package.json` (the four
`wf-*` scripts), `CLAUDE.md` (the row of « Read before the work touches it », op-wireframes among the skills),
`op.config.json` (`"wireframes": "wf"`). Then `npm run system`, and the site's own `src/data/wf/site.json` and pages.
The starter has no example (Sam, Dec 2: a new site must start with none): its map is empty, and the kit shows once
the map has a first page. A site whose scripts or integration differ from the
starter's merges them by hand: `git diff` against op-astro first.
