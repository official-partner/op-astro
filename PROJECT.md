# Decisions

One line per decision: the date, who asked, what was decided and why. The newest at the top.

- 2026-12-16, Sam (Sani, 21:05: « les transitions entre les pages ne fonctionnent plus comme avant… tu pourrais
  appliquer la même et l'intégrer dans le starter »): **OP's frame keeps the router**, as Muze has had since Dec 15.
  BaseLayout.astro `routed` is true in OP's frame (OP's proxy sends its header with the router's request, the next
  page's OpFrameMarks runs at the swap, OP's bridge puts itself back at astro:page-load); only the Studio's draft
  mode loads every page whole. Also in Sani, Soma and B.Cycle. Checked: check 0 errors, build; on Sani's on-demand
  build, a page asked with OP's header carries the router and the marks. Not verified in OP System itself.
- 2026-12-16, Sam (Sani, 20:57: « il faudrait que tu fasses le changement dans le starter et dans nos sites qui
  utilisent Sanity », after his first try of OP's Edit and the Studio's Presentation on Sani): **a rich title is its
  own heading; « Open in Studio » opens a tab of its own.** OpFrameMarks.astro named a rich text's element by climbing
  from a span past every `p` and `h1` to the first box, as for Lumos's RichText: a title in two weights sits in the
  page's own `h1`, so Sani's hero title took the hero's tag, lead and buttons with it and OP's Edit wrote them all into
  the title. Now the element is the lowest one that holds every span of the field; a heading is the field itself; a
  paragraph among neighbours is the field itself; a lone paragraph alone in its box still gives the box. Tried on Sani
  with eight made-up cases in a browser (a tag, an h1, a lead, a button, an h2, a rich lead with a link, a RichText of
  one paragraph, one of several blocks). SanityPreview.astro: in a frame, a click on a link of the overlays' own
  element (`sanity-visual-editing`) to another origin opens a tab; Sanity's overlays follow it in the frame, and the
  Studio opened inside its own preview while they were not joined to it. The same two files are in Sani, Soma, B.Cycle
  and Muze (their PROJECT.md, Dec 16). Checked here: check 0 errors, build. Not verified: in OP System and a Studio.
  Seen on Sani and not in the starter yet: a staging on Cloudflare's Previews keeps SANITY_TOKEN as the Preview
  `review`'s own secret (`npx wrangler preview secret put`, the dashboard refuses it on a Worker of files only);
  Sanity's pictures resized by Sanity's image service on the staging (Sani's src/utils/image-service-staging.ts); the
  Studio's overlays take over 15 seconds to join on a first load (not explained).
- 2026-12-16, Sam (Muze, 20:07: « pour commenter, je toucherai pas aux animations, juste pour le mode edit »): **only
  Edit has the texts whole; Comment leaves the motion as it is**. `src/utils/op-edit.ts` (`unlessEditing`) takes the
  place of op-pick.ts (`unlessPicking`, which also answered Comment): it steps aside while `data-op-pick` says « text »
  and sets itself up again for what is below the view when it says anything else or goes. Checked on Muze (its home,
  À propos, Services, a creator): Comment on, the motion as it was; Edit on, 0 pieces left and every text's markup as
  written; Edit to Comment, then off, the texts in view unchanged and those below coming in again.
- 2026-12-16, Sam (Muze, in OP System: « en mode edit, on kill les animations de texte… si on quitte le mode edit, on
  peut recap les animations… mettre ça dans le starter… pour tous nos sites »): **texts whole while OP's tools pick**.
  `src/utils/op-pick.ts` (`unlessPicking`): a script that cuts texts (SplitText) or hides them until they are reached
  sets itself up only while no tool of OP's app picks (`data-op-pick` on `<html>`, written by OP's bridge for Edit and
  Comment); when one starts, every text is whole and shown at once; when it stops, what is below the view is set up
  again, nothing in view changing (docs/finishes.md, OP's tools; CLAUDE.md, Every component). In OP's frame the motion
  otherwise plays as on the site. Checked on Muze, its reveal on the helper: picking, 0 pieces left, 18 of 18 texts'
  markup as written, every text shown; picking ended, the screen the same pixel for pixel, the texts below coming in
  again. Also: OpFrameMarks takes a mark out of an attribute however a page's code broke it (eight of its characters or
  more; Muze's founder alt had kept short runs); a page waits for Sanity 4 s at most on the staging and in OP's frame
  (src/utils/cms.ts `WAIT`, then the last content read, else the files; the published words for the drafts; a build 30
  s), and says its time in `Server-Timing` (render, sanity) (docs/sanity.md, How long a page waits for Sanity).
- 2026-12-16, Sam (a screen recording of a page change in OP System: « un double fade lagué… la page réapparaît »; « le
  kit, je l'enlèverai complètement de la liste des pages… appliquer ça au starter aussi »): inside OP System's frame the
  wireframes give no page fade of their own, the app fades the stage itself (the layout's head script skips the
  transition on `pageswap` and `pagereveal` when framed; opened on their own, the fade stays). The kit (/wf/kit) is
  out of the pages OP System lists: the team's reference, reached by its address (site.json `wireframes.kit`).

- 2026-12-16, Sam (after Moja's wireframes: « ces genres de changements-là, tu peux les mettre dans le starter pour être
  sûr qu'on les construit comme ça pour les prochains »): the wireframe kit, 1.2.0 (docs/wireframes.md).
  - A form's confirmation lives in its form (`sent`), shown in the form's place when its button is pressed
    (`?sent=<its name>` shows it at once); never a page or a popup of its own.
  - The toast (WfToast): a link that leaves the site is never followed from a wireframe, the toast says where it
    goes; a button or a form with nothing behind it says nothing happens. Its words are the map's (`outside`,
    `nothing`).
  - A page's `folder` in the map: the pages of one part of the site (a shop, the legal pages) in a folder of OP
    System's list of wireframes, each under its own name (site.json `wireframe.folder`).
  - What Moja's kit had and the starter did not, brought with it: the map's `banner`, a page's or a template's own
    bar `button`, the foot's `signup`, a form's `to`, an outside address kept as a fact.
  - wf-flow plays three more paths (sent, outside, nothing). Not played here: the starter has no wireframe page, so
    the kit was checked on Moja (13 of 13 paths); here the build, the types and the rules pass.

- 2026-12-16, Sam (« oui, update le starter », after Muze's first build from Sanity): **Sanity's pictures as good as
  the files'**. Found by `npm run compare` between Muze built from its files and from its Sanity project:
  - Sanity's CDN compresses a picture again when asked as it is (a JPEG to a fetch that does not ask for WebP), then
    Astro compresses it: 42 dB against the original where one compression gives 46. The static build asks for the
    lossless PNG (cms.ts, `FETCHED`): Muze's full-size pictures came out byte for byte the same as from its files. The
    staging, which hands the CDN's picture through as it is, asks for WebP (742 kB to 75 kB for a pose);
  - `img(picture, { height })`: a Sanity picture resized on one side keeps its proportions (Muze's poses were
    stretched, 438 wide where 321 is right);
  - Img optimises a sized Sanity picture also when it is spread (`<Img {...img(pic)} />`, the way docs/content.md
    writes it): #26 did it only for the object form, so the spread form without a variant handed the browser the CDN's
    address (now the PNG) and, with a variant, offered widths wider than the picture;
  - `sharePicture`: an item's share image a JPEG 1200 wide at most, from the files or from Sanity (Muze's creator
    pages passed the picture's own address: a WebP, or from Sanity the PNG); a page's (`shareImage`) no longer
    carries two `fm`.
  Checked here: the starter's own build before and after (no Sanity project, so the pictures are the files'); the
  Sanity path on Muze (PROJECT.md there, Dec 16). Left: B.Cycle and Soma take it at their next starter update.

- 2026-12-15, Sam (Soma: « le loading joue pas ici », its staging): the loading screen's ground came from base.css and
  op.config.json read from the disk when the page is made; the staging makes its pages in the Worker, which has no
  disk, so every staging's cover had no ground (a logo loader too). Loader.astro imports both into the build now, and
  gives a custom screen the same ground (`loaderTheme` first). Left: the `mark` preset still reads public/favicon.svg
  from the disk (no site uses it yet).

- 2026-12-15, Simon and Sam (Simon's typography skill, first run on Soma; Sam: « oui… ça doit marcher avec du contenu
  Sanity, idéalement le moins de JS possible »): the words are set by the rules of their language as the build reads
  them, never in the visitor's browser: src/cms/typeset.mjs (English, Quebec's French by the OQLF, France's), given
  each text field of the model by src/utils/cms.ts (pages, lists) and content.ts (collections), Sanity's and the
  files' alike, and the shared words by i18n.ts. What the client stores stays as typed; Sanity's invisible marks stay
  whole; set twice is set once. Every build runs `npm run typo` on its pages for what was typed in the code, as the
  SEO check (stops on a machine, warns on Cloudflare, a baseline). Its tests: `npm run test:typeset`. Built and
  checked on a copy of the starter: a page read from its file and from Sanity's seed gives the same HTML. The 404's
  words set by hand; the starter's placeholder home says `data-typo="off"`. `npm run widths` counts two words held by
  a no-break space as two. Not checked: the Studio's preview (drafts with Sanity's marks) on a real project, Safari.

- 2026-12-13, Sam (« suite du plan »): the Studio easier to read, as on B.Cycle: rows named by their words, three tabs
  (Words, Pictures, For Google), `max`, `readOnly` and `hidden` in the model; the Studio's workflow installs the site's
  packages too and runs when it changes. A site's words the client may change (a footer's, a button's) go in a « Site
  words » page of the model, never in src/data/words.json, which keeps what a screen reader hears.
- 2026-12-13, Sam (« texte enrichi : go… prioriser un bloc texte seul rich texte »; « le link est pas facile à modifier
  pour le client ? ni sur OP »): a text of more than one paragraph, or with a link, is one rich text field (`rich`,
  `lrich`): HTML in the files, Portable Text in Sanity (src/cms/portable.mjs), a link picked from the site's pages or
  typed in the Studio (studio/LinkInput.tsx, the model's `LINKS`), shown in Lumos's RichText and styled from its box.
  OpFrameMarks names the box for the whole field. src/utils/rich.ts (Contenu's Markdown, read by nothing since Dec 12)
  removed. Checked: npm run test:portable 6 of 6, types, the build, the Studio's schema and build.
- 2026-12-13, Sam (« fusionne sur main #11, puis #12, puis #19; règle le bug de grille »): #11 and #12 taken onto
  today's main (#20), #19 merged; the wireframes' --wf-columns is the site's grid under its own name (wireframe.css
  says `--site-columns: var(--wf-columns)`), an area's own count `--_cols`: the build's grid warning is gone.
- 2026-12-12, Sam (« un autre review poussé de sécurité, voir si y'a d'autres failles comme ça »): OP's signature for
  the frame named this site's address alone, and any OP project may name any address as its site: someone of another
  studio, with a project of theirs pointed here, would have been given the drafts. The signature now names the Sanity
  project too (« v2 »), which OP System signs only for a project that keeps a key Sanity accepts for it; the site
  checks it is its own and refuses the first version (src/utils/op-frame.ts, `frameCheck`'s « other »). Checked on a
  machine: its own project signed; another project, another site, another key, an old one, v1: what is published.
- 2026-12-12, Sam (the Studio's Presentation on B.Cycle, « Unable to connect », a grey frame): the Studio's frame,
  asked without a good cookie, gets a few words saying the preview could not open and why, never the public page a
  frame may not show (src/middleware.ts `studioNote`, src/utils/sanity-preview.ts `cookieRefusal`), as on B.Cycle.
- 2026-12-12, Sam (« un bon ménage, review ce qui est bâti »): the Studio's draft-mode cookie is signed by the site (a
  typed one read every draft: found on B.Cycle the same day, before this reached `main`), OP's frame shows drafts on OP
  System's signature only, for who may edit; a field shown as HTML is kept to its `marks` (src/cms/marks.mjs).
- 2026-12-12, Sam (« le starter OP, pour pas avoir besoin de refaire toutes les étapes comme B.Cycle »): the client's
  content is in Sanity in every new site (docs/sanity.md): B.Cycle's machinery, made generic (the model empty, the
  Studio, its column and its preview made from it, the project in op.config.json's « sanity »); OP's frame signed by
  OP System (src/utils/op-frame.ts: no secret on the site); OP's former Contenu gone (src/live.config.ts,
  content-loader, draft, `listMarks`). Checked: types, the static and live builds, the seed's check, the Studio's
  schema and build (empty, and with B.Cycle's model).
- 2026-12-08, Sam (« faudrait être sûr que ça arrive pas par la suite… quand on met le site dans l'app, faudrait que ça
  fonctionne »): B.CYCLE, moved into the app with an op.config.json that still said `starter: "pages"`, showed the
  app's empty states instead of its pages. The build now decides from what is built: once the site has a page of its
  own (not the starter's home, a wireframe, a system page or a version), site.json says `phase: "build"` and no
  `starter`, whatever the file says, and the build warns so the file is put right (integrations/op-system.mjs).

- 2026-12-08, Sam (the plan « OP bêta », step 6, the repos' audit): `npm run audit` (scripts/audit.mjs) says whether a
  site stands on its own: its skill, what a clone needs, the pages every site has, the SEO, the languages, the media,
  the forms, what a screen reader needs, the redirects, the icons (docs/checks.md). On the starter it fails on the
  skill's frame, as it should: a site writes its own.

- 2026-12-08, Sam (the plan « OP bêta », step 5, « Le skill de chaque projet »): every site has its own skill,
  `.agents/skills/this-site/SKILL.md`, beside OP's method: its pages, content, system, languages, writing, who changes
  what and how a change is checked, in one or two pages. The starter's is a frame Claude fills at the end of the build;
  OP's connector gives it to every Claude before any work (get_project).

- 2026-12-07, Sam (« allons-y avec ton plan de match », the plan « OP bêta », step 3: the site's side): a page has a
  short name for OP System (the layout's `name`, else its title without the site's name, whatever separates them:
  docs/versions.md); a version of a page lives in `src/pages/versions/`, says `versionOf`, stays out of search and the
  sitemap, and site.json gives it as OP System's versions (`variantOf`, `variant`, `idea`); a site of several
  languages lists them in `SITE_LOCALES`, Astro's routing puts the others in their folders, BaseHead writes hreflang,
  the nav links the other languages and site.json gives `languages`, each page's `lang` and `alternates`
  (docs/languages.md); the pictures and the videos load ahead of the reader (MediaLoad, Curveball's video rule moved
  here, `npm run media`: docs/media.md). A site of one language changes in nothing but the loading.

- 2026-12-07, Sam (« pas de UI du site web dans l'image de partage, genre la nav dans Soma »): a share image never
  shows the site's interface: never a capture of a page with its nav, a button or a banner; a photo of the page's own
  subject, or the logo on the brand's colour (docs/look.md). A logo kept elsewhere than src/assets/logo/logo.svg is
  named in op.config.json `logoFile` (Soma's wordmark, public/masks/wordmark.svg).

- 2026-12-07, Sam (« faire une passe sur nos sites existants pour revoir le favicon et l'image de partage »): the
  iPhone icon sits on the brand's colour too, like the share image (`iconGround` for another). On that ground the mark
  and the logo keep their colour when it shows (contrast 3 or more); in currentColor, or in one colour that hardly
  shows, they take the colour the brand writes on its own colour (the text of the theme whose background is
  `brandColor`, `loaderTheme` first), else the mark's colour, else ink or white. A mark that almost vanishes on a tab
  takes the brand's colour there when it shows well, else ink or white; favicon.ico is drawn in the light tab's colour.
  Brought to Muze, Curveball, Dr Tranter, Sani, Soma, Amélie Haeck, The Deli, Moja and Atelier Nord the same day.

- 2026-12-07, Sam (« le smooth scroll et la transition de page, c'est toujours inclus… pas besoin d'avoir un feature
  dans l'app pour contrôler ça »): every site has the fade between pages and the medium smooth scroll from its start
  (op.config.json `"transition": "fade"`, `"smoothScroll": "medium"`; a missing key is that default, `false` only when
  the team asks); the loading screen stays off until asked. OP System's « Expérience » went: the team asks Claude in a
  conversation, and site.json no longer carries `motion`, nor the smooth scroll `op:glide`. Lenis stands aside where it
  would get in the way: a page with an iframe that takes the wheel runs the browser's own scroll (a video player keeps
  it, `data-lenis-keep` for another embed checked), a block with `overflow: auto` or `scroll` scrolls natively while it
  can (`allowNestedScroll`), a `<dialog>` never moves the page (docs/finishes.md).

- 2026-12-07, Sam (« il faudrait updater ça quand on a un design… pas prendre pour acquis que le favicon est final,
  donc juste faire une nouvelle round à ce moment-là »): the initial is a placeholder for a project's first days. When
  the build starts (a design, the logo, `phase` "build"), the favicon gets a new round: mark.svg from the logo, the
  icons and the share image made again (docs/look.md, README.md). favicon.mjs says so at every build while the site
  has its logo or is in phase "build" and the icons are still the initial.

- 2026-12-07, Sam (« image de partage : ça peut être le full logo, sur les couleurs principales du brand/site »): the
  share image (public/og-image.jpg) is the whole logo (src/assets/logo/logo.svg), centred, at most half the width and
  a third of the height, on `brandColor` (or `shareGround`); a logo in currentColor takes ink or white by contrast, a
  logo whose colour hardly shows on the ground goes on ink or white. No logo yet: the mark, else the initial (the
  starter's white « N » on ink). First on Muze (black logo on lime). docs/look.md, README.md.

- 2026-12-07, Sam (« prioriser des icônes sur fond transparent et non pas fond de couleur avec une lettre… changer
  cette règle-là dans le starter… prioriser la première lettre du logo, analyser le logo en SVG… ou un élément
  graphique du site »): **the favicon is the mark on no ground**. `src/assets/logo/mark.svg` is an element of the logo
  (its first letter's own path by default, else a symbol or a shape of the logo, else a graphic element of the site),
  filled in its colour, in a square viewBox fitted to it (its longer side 92 to 96 %), never a letter on a square of
  colour. scripts/favicon.mjs version 2: favicon.svg and favicon.ico are transparent; apple-touch-icon.png (iOS fills
  transparency with black) and og-image.jpg put the mark on a ground, ink or white by contrast or `iconGround`; where
  the mark almost vanishes on a light or a dark tab (OKLab distance under 0.12), favicon.svg gives it ink or white
  there (`prefers-color-scheme`, scoped to the mark's group so the loader's inlined copy styles nothing else), or
  `faviconLight` / `faviconDark`. A site with no logo: its initial in strokes in `brandColor`, transparent (the
  starter's « N » in ink, white on a dark tab). First on Muze (the logo's M in lime). docs/look.md, README.md.
  The staging linked no SVG icon (BaseHead looked for public/favicon.svg when the Worker renders the page, where there
  is none): the build now says whether there is one (`__OP_SVG_ICON__`, astro.config.mjs).
  Checked: the icons drawn at 16 and 32 px on Chrome's light and dark tab bars, Muze's and the starter's.

- 2026-12-01, Sam (20:43: « les skills, je les mettrais aussi dans le starter… si on n'a pas le connecteur »; « est-ce
  que Claude, la première étape, c'est de voir s'il peut lire un skill »): OP's eight skills are in each site's own
  repository, `.agents/skills/op-…/SKILL.md` with its link in `.claude/skills/`, written by OP System when it makes
  the site (op-system, worker/make.js skillFiles), not kept in the starter, which is public. Claude Code lists a skill
  by its description and loads its text when the work calls for it, so the eight cost a line each until used; CLAUDE.md
  asks for the skill before the action. The connector's `get_skill` gives the same text, the newest.

- 2026-12-01, Sam (20:43: « pour les vérifications automatiques, il faudrait trouver une solution… à corriger en
  premier »): the dependencies move together, as the Oct 27 line said they would. Astro 7.3.8 -> 7.4.14,
  `@astrojs/cloudflare` 14.3.4 -> 14.4.10 (still pinned: the staging's adapter moves only when checked), wrangler,
  sitemap, check, lenis, playwright-core, prettier to their latest; `ws` held at 8.22.3 or later by `overrides` (it
  comes with Cloudflare's local tools, never in a site's files). GitHub's CI failed on every push since the audit
  found 9 advisories (7 high: Astro, zod, ws through miniflare); it finds none now. Checked: `npm run compare` around
  the change (7 of 7 pages of HTML, 14 of 14 pictures, 25 of 25 presses the same), the staging's build (`OP_LIVE=1`)
  served by wrangler (/, /composantes, /wf/ 200, an unknown address 404), check, rules, wf-links, wf-flow.

- 2026-12-01, Sam (Nov 30, the plan « Wireframes OP : système et plan de dev », phase 1, carte blanche for the night):
  the wireframe kit is in the starter, for every site (docs/wireframes.md). Wireframes are real pages under /wf/,
  built by one route (`src/pages/wf/[...page].astro`) from data (`src/data/wf/<page>.json`, the map
  `src/data/wf/site.json`), styled only by `src/styles/wireframe.css`, written by `npm run system` from
  `system/wireframe.json` (version 1.0.0, the canvas kit's values: Geist, four text styles, grey and one orange).
  19 parts in `src/components/wireframe/`, 13 section types (`src/wireframe/schema.ts`), two marks (the dotted
  `proposed`/`decide`, the orange ground of `write` alone: Q1), `pending` a map field -> state on the object that
  holds it, options as pages grouped in the map, a collection's template filled from its item (`{field}`), the menu and
  the video view as full-screen dialogs, fades only (cross-document view transitions, off with less motion), one
  script (`wf.ts`, in onPage). Never live: noindex, out of the sitemap, no /wf/ page on main once it is live
  (`__OP_WIREFRAMES__`), dist/wf removed there, `npm run rules` refuses a link from the site to /wf/ (wf-link) and a
  value typed in a wireframe's file (wf-value). site.json marks each /wf/ page with `wireframe` (`kind` page, item or
  kit; `template`, `collection`, `item` for a template's item; `pending` counts) and adds `wireframes` (base, version,
  order, templates, shared pending). Four checks: wf-copy, wf-links, wf-flow, wf-pending.
  Decided by Claude on the way (Sam asleep): the cards of a section are a list inside the page's file
  (`<file>#<section id>.items`, the bridge's « list inside an item »), never a file per section; the kit page is
  served by the same route (`/wf/kit`), so the live site never builds it; a fact (email, phone, address) is written
  once in the map's `facts` and named `@email` elsewhere; the anchor offset is on the sections (`scroll-margin-top`),
  not the page, since a scroll padding made a keyboard focus in the sticky bar scroll the page (found by wf-flow).

- 2026-11-12, Sam (20:06, « GO! lance ca! », the rest of the starter's update he had approved in the review of the
  process): the system is one file. `system/site.json` holds every value and where it comes from, `npm run system`
  writes `src/styles/base.css` from it (system/README.md), and `npm run rules` fails on a base.css that is not what
  the file gives. Tranter and Curveball each had a generator of their own; this one does both scales (Lumos's one
  fluid line, and two segments for a site drawn at one computer width: checked against Tranter's values on five
  tokens). The starter's base.css, generated, is line for line the one written by hand but for the motion block.
  Motion is named once, as OP's skill op-motion names it, the same on every site: `--faster-duration` (150 ms),
  `--hover-duration` (250, was 140), `--open-duration` (450, was 240), `--base-duration` (800), `--slow-duration`
  (1200); `--ease-out`, `--ease-arrive`, `--ease-travel`, `--ease-leave`. The starter's own components now answer on
  `--ease-out`, a page leaves in 450 ms and arrives in 800 (were 320 and 560); `--ease-smooth`, `--ease-osmo` and
  `--ease-rebound` stay for the components that name them. Compared before and after: the 4 pages' HTML, 8 pictures
  and 3 presses the same (a duration does not show in a still picture: the hovers were not looked at).
- 2026-11-12, Sam (same ask): CLAUDE.md is short (99 lines, from 345) and opens on what a site has of its own. The
  machinery moved, word for word, to docs/ (op-system, content, finishes, look, redo, security, checks), each read
  when the work touches it; CLAUDE.md says which. Not done: the windows kept in a `<template>` until they open
  (Sani's, Nov 12) stay Sani's, since the starter's Modal is Lumos's own and no second site needs them yet.

- 2026-11-12, Sam (19:12, « peux tu update le starter? », after the review of how Tranter, Curveball, Sani and
  manœuvre were built: OP's rewritten skills name checks that lived only in Tranter's repository, as Python written
  that night): every site made from the starter has four checks. `npm run rules` (the rules of one system, on the
  sources; the build runs it, stops on a machine and warns on Cloudflare, the count in site.json `system.rules`; a
  failure the team accepts in review/data/rules-baseline.json), `npm run measure` (each `data-figma` element against
  the design corrected by the system, review/README.md), `npm run widths` (nine widths: overflow, the site grid, the
  image frames, proportion, line breaks) and `npm run compare` (HTML, pictures and what every button does, before and
  after). What they share is scripts/lib/site.mjs, which `npm run shot` now uses too. Checked: the starter passes its
  own rules (0), builds and type-checks clean; Tranter's home measures 92 of 92 on its target with this script as with
  its own; Tranter's two pages pass the nine widths; a page made to break each width check breaks each; compare finds
  nothing on Sani unchanged (56 pages of HTML, 6 pictures, 70 presses) and finds a changed word and a renamed window.
  Found on the way: `npm run shot` missed a lazy image with `sizes="auto"` three times in four (the starter's
  components page); it now waits for every image, whole. A text's place is measured at its first letter and the
  middle of its first line, so no `data-cap-offset` is needed. A column number is a failure, a row number is not
  (rows are a component's own). One new devDependency: pngjs (the pictures compared pixel by pixel).

- 2026-10-28, Sam (20:07 and 20:15: Contenu v2, every change a draft): the staging reads what OP publishes;
  OP System's frame sends its draft proof (`x-op-draft`) with each page it asks for, the middleware renders the page
  within it (src/utils/draft.ts, AsyncLocalStorage, `nodejs_als` in wrangler.jsonc) and the loader hands it on to
  OP_CONTENT_URL, its answer kept apart by proof. A request without the proof never sees a draft (checked with
  wrangler dev: three overlapping requests, two proofs and none, each its own answer). Nothing to set on Cloudflare.

- 2026-10-28, Sam (16:58, « je ne veux pas que mes sites soient inondés de collections »): a collection only where a
  CMS is needed: items with a page of their own (a template, the blog's case) or the same items listed on several pages
  and managed as data. Every other list (a section's cards, offers, values, prices, partners, logos) is a block of its
  page, written in the page or in src/data/ and marked for OP System's Modifier (`data-op-list`, `data-op-source` the
  file it is written in, `data-op-item`), where the team and the client duplicate, delete and move its items on the
  canvas, as a Webflow component's slots. CLAUDE.md, Content, says it for every site made from this starter; Sani went
  from 34 collections to 3 the same day.

- 2026-10-27, Sam (23:01, « vas-y », after Amélie Haeck: the « Grille » drew 12, 8 and 4 on a site of 7, the favicon
  and the SEO of the current site lost): `--site-columns` is the grid's only name, declared per screen in base.css
  (4, 8 and 12, Lumos's Grid breakpoints) beside the margin and the gutter; without it site.json's `grid.columns` is
  null (OP System says the site declares no grid), and the build warns on a page grid laid on another variable. A
  redo keeps the current site's icons (op.config.json `"favicon": "site"`, favicon.mjs leaves them), its SEO word for
  word (`seoTitle` on a layout, `seoTitle`, `seoDescription` and `ogImage` written in a collection's schema), its verification metas (`verification`) and
  its addresses (`redirects` written as 301s in dist/_redirects, `addresses` checked at the build).

- 2026-10-27, Sam (« Contenu » wave 1, GO; from the spike `live-staging-spike`, its report in op-system): the staging is
  live. Cloudflare's build of `review` (`WORKERS_CI_BRANCH`, or `OP_LIVE=1`) uses `@astrojs/cloudflare` 14.3.4 (pinned:
  14.4 asks for Astro 7.4; Astro stays 7.3.8 so main's output and Sani's version stay as they are; both move together
  later) and renders every page but the 404 on demand (integrations/op-live.mjs); main and every other branch build
  static, their files byte for byte as before (checked against main: index, 404, CSS, _headers, robots, sitemap).
  Pages read collections through `getItems()`/`getItem()` (src/utils/content.ts): OP's working copy on the staging
  (src/live.config.ts, made from content.config.ts's own `collections`, so a collection the app adds needs no other
  edit), the files elsewhere and whenever OP does not answer in 1.5 s; visible items only, sorted by `order`. Answers
  kept 2 s, read again at once on `?op-v` or `x-op-content-version`; a failure remembered 5 s; a wrong version costs
  one read; an item the schema refuses shows its file. Pictures in OP's storage only from `OP_STORAGE_ORIGINS`, with
  their size so nothing is fetched at render. The staging's pages get the static files' headers (noindex, the secure
  headers) and no-store. `<When>` (src/components/system/When.astro) for a field that may be empty, `data-op-when` and
  `data-op-field` for OP's bridge. The sample collection `team` (every field optional but `name`, `visible`, `order`,
  labels in French), its card `CardTeam` and the page `test-contenu` (out of search engines, under Système).
  Sam, 21:25: the app writes content.config.ts and the folders itself when the team adds a collection or a field, so
  content.config.ts keeps the simple form its parser reads and nothing else goes in it. `keep_vars` in wrangler.jsonc.

- 2026-10-27, Sam (15:28: « le nouveau site Astro peut créer ses propres global classes… pour la scalabilité »; OP's
  skills rewritten for Lumos for Astro the same day, op-system's docs/DECISIONS.md): a site's own global classes live
  in `src/styles/project.css`, imported in the patterns layer after Lumos's `patterns.css`, so a component's own CSS and
  the utilities still win over them and an upgrade of Lumos never touches them; each has a one-line comment that the
  build gives OP System (site.json `system.classes`: the components' classes by prefix, then the global ones, the
  project's first with their comment and their uses). Empty in the starter.

- 2026-10-27, Sam (night plan, Bloc 8d: « optimiser les documents pour Claude, sans perdre l'info importante »;
  decided by Claude overnight, Sam asleep): CLAUDE.md says each rule once and without its history: the dates and who
  asked left the rules whose date does not serve them (their history is in this file), « How to build with Lumos » and
  « Lumos for Astro is not Lumos for Webflow » point to AGENTS.md, which every session loads with CLAUDE.md and says
  both, and the pointer to op-system's README follows its move to `docs/` (`docs/bridge.md`, `op:reveal`). No rule
  changed: a script found every rule-like line of CLAUDE.md and AGENTS.md before in the two after (op-system's night
  report). AGENTS.md is Lumos's own file, as its authors publish it: unchanged.

- 2026-10-27, Sam (Oct 26: Lenis, page transitions with three simple presets or one Claude makes from an idea, a
  loading screen, each per project; decided by Claude overnight, Sam asleep): the finishing touches are op.config.json
  keys, each `false` or a preset: `loader` mark, counter or curtain (`true` stays the mark), `transition` fade, slide or
  curtain on Astro's own router (never Barba, which would fight it; `transitions: true` stays the slide),
  `smoothScroll` light, medium or strong (Lenis, loaded only where it runs: not with reduced motion, not on a touch
  screen unless `smoothScrollTouch`), and `custom` for the site's own file Claude makes. site.json announces each with
  the presets the site has, so OP System's « Expérience » can show, replay and ask for them. The curtain wears
  `.theme-brand`; the counter counts toward 90 while the page loads, then to 100. site.json no longer announces a
  transition only because PageTransitions.astro holds `<ClientRouter />`: the built pages say whether the router is on,
  and Lenis is listed among the libraries only where it runs. The Slider answers OP System's `op:reveal`.

- 2026-10-18, Sam (« est-ce que ça pourrait être plus rapide… aussi seamless que Webflow », then « go pour tout »): OP
  System's « Mettre en ligne » puts the site live itself through its GitHub App (main moved to the version seen on the
  staging, a fast-forward only), with a bar to the site itself; a request to Claude only when the App is not on the
  repository, done from the connector's guide (`get_guide("astro")`, Live), the one source of those steps. The launch
  writes `domain` and `live` in op.config.json, and `SITE_URL` reads `domain` from it.

- 2026-10-18, Sam: `npm run shot` (scripts/shot.mjs) takes the built pages as full-page PNGs at the widths asked, with
  no browser downloaded, and CLAUDE.md (Check what you changed) says which pages to look at by what changed, at the
  comment's width and at 390, before a change is called done. A session had lost three turns on its own screenshots
  (Playwright missing, a wrong first picture, a window too tall) and had not looked at the phone width.

- 2026-10-17, Sam (« je te fais confiance pour les décisions »): a new site starts from OP System's « Un nouveau site »
  (Cloudflare's Deploy button on this repository, which must be public for it; by hand until then), then a request of
  kind `setup` to Claude. The team's « Mettre en ligne » in OP System is the ask to publish (requests `publish` and
  `launch`, the only queue work that reaches `main`). Every build serves secure headers and fails when `dist/` holds a
  secret key, so a key never reaches the published site. Design and motion follow OP's craft (the connector's guides
  `direction` and `critique`, or OP's skills). Wrangler 4.135 at least, for `wrangler preview`.

- 2026-10-17, Sam (« un loading screen par projet et un langage de transition entre les pages, comme Barba, intégré
  dans l'UX de l'app »): every site has a loading screen and page transitions ready, both off until the team turns
  them on in op.config.json (`loader`, `transitions`), so OP System can show and replay them. The loading screen wears
  the site's mark on its ground, once per tab session; the transitions are Astro's view transitions (the page lifts
  away, the next one rises in, on the site's eases), a crossfade with reduced motion. Each is restyled per client.

- 2026-10-17, Sam: the starter wears OP System's look, not Lumos's (no Lumos logo, colours, cover or showcase page;
  the credit in README.md and LICENSE only). The swatches, themes and first page are replaced with the client's.
- 2026-10-17, Sam: the site starts from OP's starter `official-partner/op-astro` (Lumos for Astro 1.0.0). `main` is
  the live site, `review` the one OP System shows; content in files until a CMS is decided.

- Nov 19, 2026 (Sam: « oui pour les deux »): a block's list is kept as data, `src/data/<name>.json`, read with `listFrom` and marked with `listMarks` (src/utils/data-list.ts; docs/content.md, Lists as data), so OP System writes a copy, a deletion or a move itself. The test page has one (src/data/reperes.json).
- Nov 19, 2026 (Sam, 17:49: « les lots c e et h »; the app's plan, lot 3, its first part): a list of a collection's items has a rule (which ones, the order, how many), written in `src/data/lists.json` and read with `listed` (src/utils/lists.ts); the rule itself is src/utils/list-rule.ts, tested alone (`npm run test:rules`, 8 tests). The test page shows one (« equipe-test »: three at most, by name). The app does not write the file yet: its Options panel is the next part.
- Nov 19, 2026 (Sam, 17:49: « les lots c e et h »; the app's plan, lot 4, its first part): an item's page can be built in sections, a field `sections` of typed blocks (`z.discriminatedUnion("type", …)`), each kind a branch of src/components/content/Sections.astro. The rule « never a list of objects » keeps this one exception. The example is the collection `notes` (a text, a quote) on the test page, with its sample on the components page. Looked at: test-contenu at 1440. Checked: types 0 errors, the build (rules 0 failures). Not verified: the live staging's build (`OP_LIVE=1` stops in this sandbox on a network call, with or without this change), a kind with a picture.
- Nov 20, 2026 (Sam, Nov 19, 17:49; the app's lot 4): a kind of section with a picture, « visual » (image, alternative text, caption), in the example collection `notes`; its stand-in picture is a copy of the team's blue one (src/assets/content/notes/). Looked at: test-contenu at 1440 (the picture and its caption show). Checked: types 0 errors, the build (rules 0 failures). Not verified: the live staging (`OP_LIVE=1` does not run in this sandbox).
- Nov 24, 2026 (Sam, 17:36: « Lot 1 a 4: go »; the review of Edit and Contenu, op-system docs/review/2026-11-24): a formatted text has one reader, `src/utils/rich.ts` (richHtml, inlineRich, richMarks), which reads exactly what the app writes; `content-loader.ts` gives OP's last good answer for ten minutes when a read fails, then the files, and takes a 404 as the files' at once; `content.ts` reads visible, draft and order under the app's own lists of names. On main since Nov 24, 22:05 (Sam: « oui, fusionne »); Atelier Nord has the three on its review.
- Dec 1, 2026 (Sam, 10:07: « on veut vraiment que tout soit aligné avec la grille dans les wireframes »): the wireframes sit on the site's own grid, read from system/site.json (columns, margin, gutter, the Grille's); every part places itself on its columns (docs/wireframes.md, The system). wireframe.json 1.1.0.
- Dec 1, 2026 (Sam, 10:07): a page change fades out then in, more visibly; Close goes back to the last page at the place it was left, with no scroll seen, in a slower fade (docs/wireframes.md, Motion and paths).
- Dec 1, 2026 (Sam, 10:07: « des items qu'on n'a pas besoin sur le site, qui restent en place »): the starter has no sample content any more: the `team` and `notes` collections, CardTeam, the page `test-contenu`, src/data/reperes.json and the rule `equipe-test` are gone; the wireframes' example lists its people in its page.
- Dec 1, 2026 (Sam, 10:53: « pendant la phase wireframe… c'est les wireframes qu'on voit en premier »): op.config.json `phase` ("wireframes", then "build"), written in site.json's project; the starter begins in "wireframes".
- Dec 1, 2026 (Sam, 11:38: « vider les pages plutôt que les cacher, oui »; « T4 remplace l'accueil du starter par un état de l'app, oui »): op.config.json `starter` (true, then "pages", then removed), written in site.json's project: while it is there OP System shows its own empty states (« No page yet », « No Web System yet », « No components yet ») in place of the starter's home, its Web System and its components page, which stay in the pages' menu. The starter's home no longer offers « Ouvrir OP System » (it opened the app inside the app).
- Dec 1, 2026 (Sam, 11:38: « l'option B pour les visuels »): Media, the wireframes' real pictures and films, shown only when OP System's « Media » switch is on (or `?media=1`): `src/data/wf-media.json` (a key, a picture or a film), `media` beside a `visual`, drawn by wf.ts; a place with none says « Missing » (docs/wireframes.md, Media). The starter's file is empty.
- Dec 1, 2026 (Sam, 12:59: « les testimonials stackent un par-dessus l'autre »): several quotes sit on the grid's columns (WfGrid, `columns`); only a quote alone in its section keeps the head's width. Media: a file of the site (« /wf/media/… ») is read from where the wireframes really are (wf.ts, rooted).
- Dec 1, 2026 (Sam, 13:38: « c'est des abréviations, c'est normal qu'ils soient en all caps »): caps-typed lets two abbreviations side by side stand (two words of three letters at most: « FIL LA », « APA UK »).
- Dec 1, 2026 (Sam: « remanier nos projets starter puis la façon qu'on construit nos sites en Astro pour que la
  méthode de Stacki fonctionne »; 22:22: « porter ce remaniement dans le starter »): words are shown from what is
  written plainly, so OP System's engine follows each text to its own string by its path (docs/content.md, Read as
  written). `checkList` replaces `listFrom` (a check beside the data, the page reading the file's own items);
  `slotContent` keeps the source markers' comments; the rules are in docs/content.md and CLAUDE.md. Tried first on two
  sites, their built pages the same. The starter's own build before and after: 0 of 33 files differ; `npm run check`
  and `npm run rules` clean. Left as they are, to do with a marked build of the starter to measure them: the
  wireframe kit's texts (`WfSection.astro` reads `s.text?.map`), `Section.astro`'s `containerAttrs = {}` (Lumos's
  own file), and a rule of `npm run rules` for these patterns.

- Dec 2, 2026 (Sam, 12:20: « le gras ou l'italique du texte riche… pas des spans »; 12:21: « inclure ça dans le projet
  starter »): a title in two weights is a rich text written on the page, its other words in `<strong>`; what bold and
  italic look like is a text style's `strong` and `em` in system/site.json (`npm run system` writes
  `--h2-strong-font-weight` and the rule for `<strong>` in the style). The starter's headings say bold is the bold
  weight (docs/content.md, Rich titles; system/README.md).
- Dec 2, 2026 (Sam, 19:08: « retirer l'exemple du starter »): **the starter has no example wireframes**. Moja, made from
  the starter, came with Atelier Nord's example (Accueil, its option B, Contact, a copy deck). Gone: src/data/wf/example.json,
  example-b.json, contact.json, review/copy/example.md; the map (src/data/wf/site.json) is empty (no page, no fact, no link,
  no button); the kit (/wf/kit) is built once the map has a page or a template (src/wireframe/data.ts, `hasPages`), so a new
  site shows no wireframe and OP System offers to make them. Checked: check 0 errors, build (and OP_LIVE=1), rules 0
  failures, wf-links, wf-copy, wf-pending.
