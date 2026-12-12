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

## What OP System makes with a new site
« New site » in OP System makes, with the repository and the Worker (op-system, worker/make.js): the Sanity project
and its dataset `production` (public: published words are public anyway), its CORS origins (the staging, OP's
address, this machine), a Viewer key set as the Worker's secret `SANITY_TOKEN` (the staging's drafts), an Editor key
kept, sealed, by OP System (Edit's writes; never in this repository), and `op.config.json`'s « sanity ». Nothing to
copy by hand. What is left is the build's: the model, the Studio and the import, as the pages are made (below).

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

## How the build reads it
- A project in `op.config.json` (or `SANITY_PROJECT_ID` / `SANITY_DATASET` in the build's environment): every document
  of the model is read once per build, published only, and turned back into the files' shape.
- A picture from Sanity is `{ src, width, height }`, cropped as the client cropped it (the frame stays centred: a new
  focus is a new crop, never a focal point in code). `<Img>` takes it as it takes an import, and Astro downloads and
  optimises it at the build (`image.domains: ["cdn.sanity.io"]`): visitors are served by Cloudflare. A page's share
  image is asked of Sanity's CDN at 1200 wide.
- A document Sanity does not have yet is read from its file, with a `[sanity]` warning in the build.
- Videos never go to Sanity (no streaming): a field keeps only their id.
- The staging (`review`, rendered per request) reads what is published again every 5 seconds (`FRESH`), so a publish
  shows there without a build. Publishing rebuilds `main` through a Sanity webhook to the Worker's deploy hook (at the
  launch: docs/op-system.md).

## OP's Edit
- OP System's proxy asks each page with `x-op-frame`, signed by OP System for this site's own address
  (src/utils/op-frame.ts: Ed25519, OP's public key in the code, no secret here). Signed: the page is rendered from the
  drafts (with `SANITY_TOKEN`); anything else: what is published. Either way its words carry Sanity's invisible marks,
  and src/components/system/OpFrameMarks.astro turns each into `data-sanity="id=…;type=…;path=…"` on the element its
  text is in, with `data-sanity-marks` (what the field may hold: the model's `marks`), the words left clean, before any
  of the site's scripts runs. The response says what the frame got: `X-OP-Frame: drafts | published [error]`.
- Edit writes the text into the document's draft (OP's worker, with the Editor key OP System keeps); « Publish » in
  Edit's bar publishes the drafts. The staging link and the live site show what is published.
- A value the page's code compares, never words on the page (an id, a link, a choice), is never marked: the model's
  `UNMARKED`. An empty text is never marked either (it would no longer be empty).
- A script that cuts a text into pieces (words that rise) keeps the marks whole at the end of the text's element.

## The Studio's live preview
The Studio's « Presentation » shows the staging beside the fields, from the drafts: it opens `/api/draft-mode/enable`
with a one-time secret (src/sanity/draft-mode.ts, a route of the staging only: integrations/sanity-preview.mjs),
checked with `SANITY_TOKEN`; a cookie then keeps the draft mode an hour for the Studio's frame, whose page may be framed
by the Studio only and loads `SanityPreview.astro` (Sanity's overlays, no React on the site). Without the cookie or
OP's signature nothing changes: the static build is the same page for page. Safari refuses the cookie in another
site's frame: Chrome or Firefox for the preview.

## Left in the code
- The site's shared words (`src/data/words.json`), read at once by `src/utils/i18n.ts`, which cannot wait for Sanity.
- A paragraph's link is HTML in a plain text field (`marks: ["a"]`); Portable Text later if a client edits many.
