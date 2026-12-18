# Sanity: the client's content

Read before changing what the client edits, the Studio, the seed or how the build reads its content.

A site made from OP's starter keeps its client's content in Sanity (Sam, Dec 10, « option B », first on B.Cycle; in
the starter since Dec 12): the client changes the words, the pictures and the lists in OP System's Edit (written into
Sanity's drafts, then published) or in Sanity's Studio; the team keeps the system, the components, the order of the
sections, the motion and the forms in the code. The site stays static on Cloudflare.

## What is where
| Piece | File |
| --- | --- |
| The site's Sanity project: id, dataset, the Studio's address (public values) | `op.config.json`, « sanity » |
| What the client edits, written once: the pages, the lists, the collections, each field's kind and label | `src/cms/model.mjs` |
| A file's value and Sanity's, one into the other | `src/cms/transform.mjs` |
| The build reading Sanity, else the files | `src/utils/cms.ts` (`page`, `list`), `src/utils/content.ts` (`getItems`) |
| The Studio (its schema, its left column and its preview, all made from the model) | `studio/` (its own `package.json`) |
| The site's content as Sanity documents, to import | `npm run sanity:seed` → `studio/seed/production.ndjson` (git-ignored) |
| The words of each page, out of the pages | `src/data/page-<name>.json` |

The files stay: with no Sanity project set, the site builds from them. They are the fallback, the seed's source, and
the shape the pages read. Once the client edits in Sanity, Sanity is the truth and the files are no longer kept up to
date.

## The site's Sanity project
One project per site, its dataset `production` public (published words are public anyway), named in `op.config.json`'s
« sanity ». Two keys, never in the repository: a Viewer key as the Worker's secret `SANITY_TOKEN` (the staging's drafts,
the Studio's preview and its cookie), and an Editor key kept sealed by OP System for the project (Edit's writes). Made
by the team when the site starts (op-system's docs/sanity.md, A new site: by hand for now; OP System makes them itself
only once Sanity gives a key that may create projects and nothing else, never with a person's own token). What is left
is the build's: the model, the Studio and the import, as the pages are made (below).

## A page's words in Sanity (while the site is built)
1. A page's words go in `src/data/page-<name>.json` and the page reads them with
   `const home = await page("page-home", homeFile)`; a block's list in `src/data/<name>.json`, read with
   `const care = await list("care", careFile)` (the same object either way: the markup never knows which).
2. The model says them: a page in `PAGES` (its `type`, `file`, `title`, `path`), a list in `LISTS` (`pages`: where it
   shows), a collection in `COLLECTIONS` (`route`). A field that may hold a link or bold words says so (`marks`).
3. `npm run sanity:seed -- --check`: every page, list and item goes to Sanity's shape and comes back key for key.
4. The Studio: `cd studio && npm ci && npx sanity schema validate`, then `npx sanity deploy` (its address,
   `op.config.json`'s « sanity.studioHost »), then the import: `npm run sanity:seed` and
   `npx sanity dataset import seed/production.ndjson production --missing` (a document already there is the client's:
   never replaced). OP's skill op-sanity says the order and the checks.

## Rich text
Sam, Dec 13: « le format rich texte est beaucoup plus pratique… même quand on a des retours de paragraphes, c'est plus
facile que plein de blocs textes individuels. Prioriser un bloc texte seul rich texte. »
- A text of more than one paragraph, or with a link, is one field of kind `rich` (one language) or `lrich` (every
  language), never a list of paragraphs (`lpars`) nor HTML typed in a string. In the files it is a small HTML
  (`"body": "<p>…</p><p>… <a href=\"/#locations\">here</a>.</p>"`); in Sanity, Portable Text, Sanity's own rich
  text: the client writes it as in a document (Enter a new paragraph), picks words and presses Link, then a page of
  the site from a list (the model's `LINKS`) or another address (studio/LinkInput.tsx). Bold, italic and lists as the
  field's `marks` say (a link, bold and italic when they say nothing; « ul », « ol » add lists).
- src/cms/portable.mjs turns one into the other (`htmlToBlocks`, `blocksToHtml`: `npm run test:portable`); what comes
  back from Sanity goes through `onlyMarks` with the paragraphs and the field's marks, and nothing else.
- The page shows it in Lumos's RichText, the field alone inside:
  `<RichText class="faq-answer"><Fragment set:html={entry.body} /></RichText>`. Its paragraphs are styled from there,
  in the page's or the component's CSS: `.faq-answer p + p`, `.faq-answer p:first-child`, `:nth-child`, a link's look
  (`.faq-answer a`). The text style is the box's (`variant`), never a class on a paragraph, which the client's
  Enter would not carry.
- In a preview each span of it is marked; OpFrameMarks gives the field to the box (RichText's `div`), named by the
  field's own path (« body.fr »), so OP's Edit and the Studio's overlays take the whole text: Enter a new paragraph,
  the format bar a link, bold and italic. OP's worker turns what Edit sends into blocks (op-system, worker/portable.js,
  a copy of portable.mjs: one is never changed without the other).
- A field moved from another kind (a list of paragraphs) is a new field name (`paragraphs` → `body`) with
  `was: "paragraphs"` in the model: the files are rewritten, the pages read the old list while a document in Sanity
  has not been moved, then the documents get the new field from the old one and the old one is removed (the Studio
  deployed first, its schema knowing the new field), and `was` goes (PROJECT.md says when).
- The Studio deploys itself from `review` when src/cms/ or studio/ changes (.github/workflows/studio.yml), with the
  repository's secret SANITY_AUTH_TOKEN (a Sanity token with the « Deploy Studio » role, made by the team in Sanity and
  pasted in GitHub, never in a conversation).

## Words every page shows
- The words of the frame the client may change (the footer's links, a « Book » button, a component's labels) are a page
  of the model of their own, « Site words » (`siteWords`, src/data/site-words.json, kind `lstr`), read with
  `await page("site-words", siteWordsFile)` in the components that show them. src/data/words.json keeps only what the
  client never sees written: what a screen reader hears, a button's label for the keyboard (B.Cycle, Dec 13).

## How the build reads it
- A project in `op.config.json` (or `SANITY_PROJECT_ID` / `SANITY_DATASET` in the build's environment): every document
  of the model is read once per build, published only, and turned back into the files' shape.
- A picture from Sanity is `{ src, width, height }`, cropped as the client cropped it (the frame stays centred: a new
  focus is a new crop, never a focal point in code). `<Img>` takes it as it takes an import, and Astro downloads and
  optimises it at the build (`image.domains: ["cdn.sanity.io"]`): visitors are served by Cloudflare. The static build
  fetches it as lossless PNG (cms.ts, `FETCHED`): asked as it is, the CDN compresses it again and Astro's compression
  comes on top (Muze, Dec 16: 42 dB where one compression gives 46). The staging, rendered per request where
  nothing is resized, asks the CDN for each picture at the size its place needs, in AVIF or WebP as the browser takes
  it (src/utils/staging-images.ts, Dec 18: before, every picture went through the Worker at full size; B.CYCLE's home
  on a phone, 8.3 MB before the first scroll, now 1.9). A picture of the code (src/assets/) is sent there as its
  file: keep it light, WebP at its frame's size. Img
  optimises a sized Sanity picture whether it is given whole or spread (`<Img {...img(pic)} />`), never offering it
  wider than itself. Resized on one side, `img(picture, { height })`: the other side follows its proportions. A page's
  share image is asked of Sanity's CDN at 1200 wide, as a JPEG; an item's, `sharePicture` (src/utils/content.ts).
- Each text field comes set by the rules of its language (src/cms/typeset.mjs, Dec 15: OP's skill op-typo): what the
  client stored stays as they typed it, the page shows it with its no-break spaces, curly quotes and punctuation, at
  the build or on the staging's server, never in the visitor's browser. The files' words go through the same, so a
  site built from Sanity and one built from its files stay the same page for page. Never a field the model's UNMARKED
  names, nor a link, an id or a choice; a rich text's words only, never its tags; Sanity's invisible marks kept whole.
  Set twice is set once, so a text OP's Edit writes back, already set, comes out the same.
- A document Sanity does not have yet is read from its file, with a `[sanity]` warning in the build.
- Videos never go to Sanity (no streaming): a field keeps only their id.
- The staging (`review`, rendered per request) reads what is published again every 5 seconds (`FRESH`), so a publish
  shows there without a build. Publishing rebuilds `main` through a Sanity webhook to the Worker's deploy hook (at the
  launch: docs/op-system.md).

## A value of another sort than its field (Dec 18)

Sanity checks a field's type in the Studio only: what an API writes comes as it was written. On Dec 18 a draft held a
list of one string where a text was (OP's Edit had written it) and a home page that wanted a string answered 500 in
OP's frame for an hour. Since then `fromSanity` (src/cms/transform.mjs) reads each value as its field's kind or not at
all: a text held in a list of one is that text, a number where a text is is its figures, anything else is the field
left empty and said once in the logs (« [sanity] « text.en » holds a list where a text is asked »). A list's items
that are no objects are left out. The page shows the rest. `npm run test:transform` gives every kind of field every
sort of thing and asks that nothing throws and that the files' sorts come out. A page's own code still reads what the
model promises: a field the model does not name is not guarded.

## How long a page waits for Sanity (Sam, Dec 16)
- On the staging and in OP's frame a page waits for Sanity 4 s at most (src/utils/cms.ts, `WAIT`): past it, the
  published read shows the last content it read (else the files), the drafts' read the published words (the reason in
  the logs and, in the Studio, on the page). A build waits 30 s, then stops. A page never waits on a slow Sanity until
  OP's proxy gives up on it.
- Each page the staging renders says its time in `Server-Timing` (src/middleware.ts): `render` (the whole page), and
  `sanity` (the drafts' read, in OP's frame or the Studio). The browser's Network panel shows them under Timing.

## OP's Edit
- OP System's proxy asks each page with `x-op-frame`. For someone who may change the content of an OP project that
  keeps a key Sanity accepts for this site's Sanity project, its value is OP System's signature for this site's own
  address and Sanity project (src/utils/op-frame.ts: Ed25519, OP's public key in the code, the project named checked
  against op.config.json's; no secret here): the page is rendered from the drafts (with `SANITY_TOKEN`). Anything
  else (a guest of a review link, anyone who types the header, another OP project pointed at this address): what is
  published. Either way its words carry Sanity's invisible marks, and
  src/components/system/OpFrameMarks.astro turns each into `data-sanity="id=…;type=…;path=…"` on the element its text
  is in, with `data-sanity-marks` (what the field may hold: the model's `marks`), the words left clean, before any of
  the site's scripts runs. The response says what the frame got: `X-OP-Frame: drafts`, or `published (none | old |
  nokey | bad)`.
- Edit writes the text into the document's draft, only where the field holds a text (OP's worker, with the Editor key
  OP System keeps for the project); « Publish » in Edit's bar publishes the documents changed through OP and no
  other. The staging link and the live site show what is published.
- A value the page's code compares, never words on the page (an id, a link, a choice), is never marked: the model's
  `UNMARKED`. An empty text is never marked either (it would no longer be empty).
- A script that cuts a text into pieces (words that rise) keeps the marks whole at the end of the text's element.
- A field with `marks` is shown with `set:html`: what comes from Sanity goes through `onlyMarks` (src/cms/marks.mjs)
  as the build reads it, so it holds those tags and no other, whoever typed it. Never `set:html` on a field without
  `marks`: a plain field is text, which Astro writes safely.

## The Studio's live preview
The Studio's « Presentation » shows the staging beside the fields, from the drafts: it opens `/api/draft-mode/enable`
with a one-time secret (src/sanity/draft-mode.ts, a route of the staging only: integrations/sanity-preview.mjs),
checked with `SANITY_TOKEN`; a cookie then keeps the draft mode an hour for the Studio's frame, whose page may be framed
by the Studio only and loads `SanityPreview.astro` (Sanity's overlays, no React on the site). The cookie is signed by
the site (an HMAC of its host, an expiry and the perspective, its key made from `SANITY_TOKEN`:
src/utils/sanity-preview.ts): one typed by hand, another site's or an old one is no cookie, and
`/api/draft-mode/perspective` changes it only for a request that carries a good one. Without a good cookie or OP's
signature nothing changes: the static build is the same page for page. Safari refuses the cookie in another site's
frame: Chrome or Firefox for the preview. A page another site's frame asks for without a good cookie gets a few words
in place of the page, which no frame may show (src/middleware.ts `studioNote`: that the preview could not open and
why, `cookieRefusal`; 401, framed by the Studio only, nothing of the site's content).

## Left in the code
- The site's shared words (`src/data/words.json`), read at once by `src/utils/i18n.ts`, which cannot wait for Sanity.
- A paragraph's link is HTML in a plain text field (`marks: ["a"]`); Portable Text later if a client edits many.
