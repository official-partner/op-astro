# A site in Lumos for Astro, reviewed in OP System

This repository is a website built by a studio with Lumos for Astro and reviewed in OP System
(https://app.officialpartner.work). It starts as a copy of Official Partner's starter, `official-partner/op-astro`
(README.md, Start a site). The site's own decisions are in PROJECT.md: search it before changing anything it may
cover. How to build with Lumos: AGENTS.md, below.

## This site
- The starter has nothing of its own. A site writes here, in a few lines, what only it has: its client and its
  language; the design it is built from (the Figma's file, its frames, the width it is drawn at); its system (the
  scale of system/site.json, the rails of its grid, its role tokens); the pages that have a target (review/data/);
  its finishing touches where they differ from the start (the fade and the smooth scroll are in every site; a
  loading screen, another transition, docs/finishes.md); what its checks must hold
  (« l'accueil : 92 sur 92 dans la cible »). The system in prose is DESIGN.md, the decisions PROJECT.md.

## Working here
- Answer in the studio's language (French at Official Partner). Code, comments and the docs are in English; the site's
  copy is in the client's language.
- Never write the dollar sign in a reply: write "dollars" or "k".
- Be direct and back opinions with numbers or checks. Say what you did not verify.
- Never write to Webflow, Figma, Sanity or any client system unless asked in so many words. Read only. The site's own
  Sanity project while the team builds it is the exception the build's steps name (docs/sanity.md, OP's skill
  op-sanity): its schema, its Studio, the import of the files; never a document the client already changed.
- The site's copy: plain, written like a person: no slogans, no rhythmic triplets, no exclamation marks, no em dashes.
  The client's copy is kept word for word unless it has an error; flag errors in PROJECT.md.
- The site's words are typed in their own case, in the pages and the content: capitals are the text style's
  (`text-transform`), never typed (Sam, Nov 22). `npm run rules` flags two words in capitals in a row (caps-typed; two abbreviations of three letters at most, « APA UK », are names and stay); the
  layout's `CopyCase` makes a copy from the page give the words as written.
- Log every decision in PROJECT.md with the date and who asked.
- Grep a long file (PROJECT.md, README.md, base.css, a large component) before reading it whole; read the part the
  change touches.
- Craft: OP's skills. Before acting on a request, find the skill that covers it in the list below and read it whole;
  a question, or a fix of a word, needs none. They are in the site's own repository (`.agents/skills/op-…/SKILL.md`,
  written by OP System when it made the site: Claude Code lists them and loads the one the work calls for) and in the
  OP System connector (`get_skill`: the newest when the two differ, and the only place in a repository that has none):
  op-web-system (starting a site, building a page, changing the system), op-global-classes (the first component, a
  look seen a second time), op-corrections (any change asked on a built site), op-design-direction (a direction, a
  new page), op-motion (anything that moves), op-site-js (a script), op-critique (before the team sees work; a new
  page gets its critique pass first), op-wireframes (a wireframe: made, added to or corrected), op-seo (a new page, a
  new collection with pages or a new item, pictures added, a page whose words or sections change what it is about,
  the launch: its title, description, share image, h1, alts and structured data in the same commit), op-sanity (a page,
  a list or a collection: the client's content in Sanity, the model, the Studio, the import), op-typo (the words set by
  the rules of their language: a typography pass, words typed in the code, a failure of `npm run typo`).

## Branches: review, then live
- `main` is the live site. Cloudflare builds and deploys it on every push: never push work to `main` directly.
- `review` is what the team and the client see in OP System. Work goes there: on `review`, or on a branch of its own
  merged into `review`.
- `review` goes to `main` only when someone asks in so many words (« publie », « mets en ligne », « publish », or the
  team's « Mettre en ligne » in OP System, which comes as a request of kind `publish` or `launch`).
- How a publish, a launch, a request from the queue and a new site's setup are done: docs/op-system.md, before any of
  them.

## The system
- `system/site.json` holds the site's system and where each value comes from; `npm run system` writes
  `src/styles/base.css` from it. base.css is never edited by hand. A change of the system (a token, a theme, a text
  style, a duration) is a change of that file (system/README.md), also when it comes from OP System's Variables.
- New CSS is the last resort (LUMOS.md, New style checklist). A text style lives in the system only, never in a
  component. A place across the grid is a rail (a named line of the site grid) and a span, never a column number.
- A treatment several of the site's components share (two declarations or more seen in three places) is one of the
  project's global classes, in `src/styles/project.css`, named for its job (no `_`, no `u-`, no `is-`), a one-line comment above it, its values
  from tokens; never a copy of the same rules in two components, never an edit of Lumos's `patterns.css` or
  `utilities.css`. Log each in PROJECT.md and DESIGN.md.
- Motion names OP's durations and curves (`--hover-duration`, `--ease-out`...), never a raw one.

## Every component
- Its script runs in `onPage((signal) => { … })` (`src/utils/page.ts`), never at the top level: with the page
  transitions a module runs once per visit, not once per page (docs/finishes.md).
- A script that cuts texts into pieces (SplitText: lines, words) or hides texts until they are reached runs through
  `unlessPicking` (`src/utils/op-pick.ts`, Sam, Dec 16): while a tool of OP's app picks on the page (Edit, Comment:
  `data-op-pick` on `<html>`), every text is whole and shown at once, so Edit changes the words as written and a
  comment lands on the text; when it stops, what is below the view is set up again and nothing in view changes
  (docs/finishes.md, OP's tools). In OP's frame the motion otherwise plays as on the site.
- A phone is a touch screen or a window under 48rem (Sam, Dec 10): what the site does on a phone, it does in a
  computer's browser at that width too. Hovers and motion drawn from the scroll under `(hover: hover) and (width >=
  48rem)`, the phone's version under `(hover: none), (width < 48rem)`, a fingertip's room under `(pointer: coarse),
  (width < 48rem)`; in a script, `TOUCH` and `STILL` (`src/utils/touch.ts`). Never `(hover: none)` alone.
- A component made for the site (`src/components/content/`, `section/`) gets its sample on the components page
  (`src/pages/composantes.astro`) in the same commit, with the client's copy or a plausible stand-in, never lorem
  ipsum: `<ComponentSample file="content/HeroBlog.astro" note="…"><HeroBlog … /></ComponentSample>`.
- The client's content is in Sanity (docs/sanity.md, Dec 12): a page's words in `src/data/page-<name>.json` read with
  `page()`, a block's list in `src/data/<name>.json` read with `list()` (src/utils/cms.ts), each said once in
  `src/cms/model.mjs`; the files are the shape the pages read and the fallback. A collection only where a CMS is needed
  (items with a page of their own, or the same items on several pages); everything else is a block of its page
  (docs/content.md).
- A block's list is data: its items in `src/data/<name>.json`, checked with `checkList` and read as they are written
  (`const care = await list("care", careFile)`, then `care.items.map(…)` in the page: docs/content.md, Lists as data).
- Words the team or the client may change are shown from what is written plainly (docs/content.md, Read as written):
  no helper, filter or built list between the page and the data, no `?.map`, no `= {}` as a property's default, no name taken out of an
  imported constant, no value looked up by an item's key in another list, a loop with a body gives back markup; OP System follows each text to its own string by that path.
- An item's page built in sections is a field `sections`, a list of typed blocks (`z.discriminatedUnion("type", …)`),
  each kind a branch of `src/components/content/Sections.astro` (docs/content.md, Sections). A collection holds two
  lists of objects and no other: its sections, and rows of small cells (credits: a role, a name), `z.array(z.object({
  id: z.string(), … }))` with texts only (docs/content.md, Rows).
- A list of a collection's items that shows some of them, sorted or counted, has a rule in `src/data/lists.json`, read
  with `listed` and marked with `ruleMarks` (docs/content.md, A list's rule): never a filter or a sort in the page.
- A title in two weights, or with an accent, is a rich text written on the page: the words that stand out in
  `<strong>` (`<em>` for a second accent), as a `Heading`'s content or a section's property given as HTML and
  rendered with `set:html` (docs/content.md, Rich titles). What bold looks like is the text style's `strong` in
  system/site.json, never a span with a class, never asterisks, never a rule in a component.
- One place per fact: an address, a phone, an email, an outside link is written in one data file every page reads.
- A row that slides sideways (a carousel) scrolls sideways only: `overflow-x: auto` with `overflow-y: hidden` in the
  same rule, never `overflow-x` alone, which lets the other axis scroll too (npm run rules, carousel-axis).
- The focus ring is the keyboard's: a site's own ring is drawn on `:focus-visible`, never `:focus`, and after a pointer
  or a finger there is none, even where a script moves the focus (a dialog's first button, the button it gives the
  focus back to): the layout's FocusRing (npm run rules, focus-ring).
- Never commit a key or put one in `src/`, `public/` or op.config.json (docs/security.md).

## Build, look, check
- `npm ci` once, then `npm run dev` (http://localhost:4321), `npm run check` (types), `npm run build` (`dist/`, its
  site.json, and the rules). Node 22.23.4 or newer.
- A page or a component changed: look at it. `npm run shot -- <page> <width> 390` (the comment's width, else 1440),
  then Read the PNGs before saying it is done, and say in the reply which pages, at which widths, were looked at. A
  shared component, a token or the layout: the home, two other pages that show it and `composantes`.
- Every build checks the SEO of the built pages (`npm run seo`, docs/checks.md): it stops on a machine on a page
  without its title, description, share image, h1 or alts, a dead link or broken structured data. Fix it in the same
  commit, never by turning the check off; one the team accepts goes in `review/data/seo-baseline.json` with its reason.
- Every build checks the words of the built pages too (`npm run typo`, docs/checks.md): the client's come set by the
  build itself (src/cms/typeset.mjs); a failure is a text typed in the code that the rules of its language would set
  otherwise (a no-break space after « à » or « a », a straight apostrophe): fix it where it is typed, in the same
  commit; one the team accepts goes in `review/data/typo-baseline.json` with its reason.
- Four checks close a step, each exits 1 on a failure:
  `npm run rules` (the rules of one system, on the sources; every build runs it and stops on a machine),
  `npm run measure -- <page>` (each `data-figma` element against the design corrected by the system),
  `npm run widths -- <page>` (nine widths: overflow, the grid, the image frames, proportion, line breaks),
  `npm run compare -- save`, the change, `npm run compare` (HTML, pictures and what every button does, before and
  after a change that must change nothing).
- Which, by what changed: a component or a style, `rules`; a designed page or a correction on one, `measure` and
  `widths`; a clean-up, `compare` around it. Say the numbers in the reply and what was not run. A failure is fixed in
  the system; one the team accepts goes in `review/data/rules-baseline.json` with its reason, never one a change just
  made.

## The site's own skill
- `.agents/skills/this-site/SKILL.md` says what this site is made of and how to change it: its pages and where each text
  lives, its content, its system, its languages, how it is written, who changes what, how a change is checked. Read it
  before any work here (OP's connector gives it to every Claude with get_project). The starter's is a frame: Claude
  fills it at the end of the build and keeps it true at every change of structure, in the same commit. One or two
  pages at most.

## Read before the work touches it
| The work | Read |
| --- | --- |
| A publish, a launch, a request from the queue, a new site's setup, site.json, a new page | docs/op-system.md |
| A collection, a field, a list, the live staging | docs/content.md |
| The client's content in Sanity: the model, the Studio, the seed, how the build reads it, OP's Edit | docs/sanity.md |
| The loading screen, the page transitions, the smooth scroll, a component's script, a filter | docs/finishes.md |
| The starter's look replaced by a client's, the logo, the favicon | docs/look.md |
| A site that replaces a current one: its SEO, its addresses | docs/redo.md |
| A page's name in OP System, its folder or its collection's template, a version of a page | docs/versions.md |
| A second language, hreflang, the language links | docs/languages.md |
| A picture or a video, when they load, `npm run media` | docs/media.md |
| A key, a header | docs/security.md |
| The shots and the four checks, in detail; the audit before a launch or a handover (`npm run audit`) | docs/checks.md |
| The system file | system/README.md |
| The wireframes (/wf/): a page, a template, the map, the kit, a correction on one | docs/wireframes.md, and OP's skill op-wireframes (`get_skill`) |
| The design as data, the target, the accepted failures | review/README.md |

## The documentation
- Astro: the `astro-docs` connector (`.mcp.json`, turned on for everyone by `.claude/settings.json`) searches
  docs.astro.build. Search it before work on routing, content collections, images, languages, view transitions or the
  Cloudflare adapter, and before saying how Astro does something: the docs, not memory. Without the connector (a
  claude.ai conversation), the links in AGENTS.md.
- Lumos for Astro: this repository is its documentation at this site's version: LUMOS.md, each component's own file
  and props, and the `lumos-*` skills. lumosframework.com/docs is the reference for the newest release (components,
  tokens, utilities, the Webflow import guide); when the two differ, the repository wins, and what a newer release
  brings comes through `lumos-upgrade-version`, never pasted from the site.

## Lumos
- Lumos for Astro is MIT, © 2026 Timothy Ricks (LICENSE): keep LICENSE as it is. An upgrade of Lumos goes through the
  `lumos-upgrade-version` skill.

@AGENTS.md
