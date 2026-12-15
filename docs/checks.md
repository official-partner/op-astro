# Looking at a change, the four checks and the SEO

Read once before the first change, then when a check's result is not clear.

## Check what you changed
- `npm run shot -- <page...> [width...]` takes each page at each width as a full-page PNG,
  `shots/<page>-<width>.png` (git-ignored): `accueil` (or `/`) for the home, another page by its route (`a-propos`,
  `coachs-fitness`), `404`, or `all`; 1440 and 390 when no width is given. It builds first when `dist/` is older than
  the sources (`--build` forces it), serves `dist/` itself, asks for reduced motion (the reveals in their final state)
  and waits for the fonts, the loading screen and every image, whole (Nov 12: a lazy image with `sizes="auto"` was
  missing from three shots in four). It fails on a page missing from `dist/` or an error in the console, and prints
  them. About a second a shot. `--parts` adds the page in parts 1800 px high
  (`<page>-<width>-<n>.png`): a long PNG is shrunk when it is read, its parts are not. `--loader` takes the loading
  screen instead, frame by frame (The finishing touches, Check one).
- After a change: the page at the comment's width (else 1440) and at 390, `npm run shot -- coachs-fitness 1300 390`.
- Which pages, by what changed: a page's own section or copy, that page; a shared component, the nav, the footer, a
  token or a theme, the home and two other pages that show it, plus `composantes`; the layout (`src/layouts/`,
  `BaseHead`, the loading screen, the transitions), `404` too.
- Look at the PNGs (Read them; the parts for a detail) before saying it is done, and say in the reply which pages, at
  which widths, were looked at.
- No browser is downloaded: `SHOT_BROWSER` (a Chrome or Chromium executable), else Playwright's browsers already
  installed (`PLAYWRIGHT_BROWSERS_PATH`: /opt/pw-browsers in Claude's cloud sessions), else Google Chrome. Without any,
  it says what to install.

## The checks
- Four commands close a step (OP's skill op-web-system, Checks). Each prints what it found and exits 1 on a failure:
  - `npm run rules`: the rules a site holds to stay one system, on its sources. No CSS in a page; no text style
    outside the system; a place across the grid is a rail and a span, never a column number; no copied block; each
    global class of project.css used in 3 places, 15 at most, none under a name Lumos uses; no raw px, hex, duration
    or z-index; no `!important`; a row that scrolls sideways scrolls sideways only; a ring on `:focus-visible`, never
    `:focus`; no fact (an email, a phone, a postal code, an outside link) written in two files; every component with
    its sample. It reads project.css and the components made or changed for the site: the
    starter's library as it came is not the site's to fix.
  - `npm run measure -- <page>`: each element tied to the design (`data-figma="<node id>"`) against the design
    corrected by the system, at the design's width: 2 px for a place, 1 px for a text's size. review/README.md says
    the two files it reads and how a section is a band of the design.
  - `npm run widths -- <page>`: at nine widths, nothing overflows from 320 px, every page grid (`.site-grid`) sits on
    the site's margin and every image frame (`.media`) on its columns; on a two-segment scale (`--viewport-min` at
    1024) every element keeps its place in proportion and the large headings break on the same words.
  - `npm run compare -- save`, the change, then `npm run compare`: the HTML, the pictures and what every button and
    link to a place does, before and after a change that must change nothing people see (a clean-up, an upgrade of
    the starter). Its pictures of what differs are in `.compare/diff/`: look at them.
- Which, by what changed: a component or a style, `rules`; a designed page or a correction on one, `measure` and
  `widths`; a clean-up, `compare` around it. Say the numbers in the reply (« 92 sur 92 dans la cible, aucune règle
  brisée ») and what was not run.
- Every build runs the rules (integrations/op-system.mjs): on a machine it stops on a failure the team has not
  accepted, so no session pushes without seeing it; on Cloudflare it warns and site.json carries the count
  (`system.rules`), so the review is never blocked. `npm run shot` and the other checks build whatever the rules say;
  `OP_RULES=warn npm run build` does too.
- A failure the team accepts lives in `review/data/rules-baseline.json` with its reason and its date (`npm run rules --
  --accept` writes today's failures there, on a site that has debt; then each gets its `why`). The list only shrinks:
  never accept a failure a change just made, fix it in the system.

## The SEO, at every build (Dec 4)
- Every build also runs `npm run seo` (scripts/seo.mjs) on the pages it just wrote, so what search engines read stays
  true at each change, not only at the launch (OP's skill op-seo says what each page gets and why). On every page
  search engines see (not the 404, the wireframes, the components page, the team's own pages, a page marked noindex):
  a title, not another page's, the site's name spelled as SITE_NAME spells it; a description of 160 characters at
  most, not another page's; a share image; one visible h1; an alt on every visible picture (`alt=""` for one that
  decorates); no link to `#` or to nothing, no outside address without `https://`; structured data that parses, the
  business on the home (an Organization or one of its kinds, a MedicalClinic, a Restaurant, or the Person a portfolio
  is for). Its notes never stop a build: a title over 60 characters, a description under 120, an alt
  over 125, one alt on several pictures, the same link words going to two places.
- Same modes as the rules: on a machine the build stops on a new failure, on Cloudflare it warns and site.json carries
  the count (`system.seo`); `OP_SEO=warn npm run build` builds anyway while fixing. A failure the team accepts goes in
  `review/data/seo-baseline.json` with its reason (`npm run seo -- --accept`); the list only shrinks.
- The words are set by the rules of their language (OP's skill op-typo, Dec 15): the client's as the build reads them
  (src/cms/typeset.mjs through src/utils/cms.ts, content.ts and i18n.ts: no-break spaces where a line must not break,
  curly quotes and apostrophes, one ellipsis, the punctuation and numbers of English, Quebec's French or France's), at
  the build or on the staging's server, never a script in the visitor's browser. Every build also runs `npm run typo`
  (scripts/typo.mjs) on the pages it wrote (not the wireframes, the components page, the team's own pages): a text
  the rules would set otherwise was typed in the code (a component's label, a page's words in its .astro file); fix it
  where it is typed, with the character itself (a no-break space, ’, …: in a prop's string always the character, in
  the text between tags `&nbsp;` works too). An element whose words stay as typed says `data-typo="off"` (a code
  sample, a brand's own spelling, the starter's placeholder home). Its notes never stop a build: an em dash. Same modes
  as the SEO (`system.typo`, `OP_TYPO=warn`, `review/data/typo-baseline.json`, `npm run typo -- --accept`).
- Structured data: BaseHead writes the site's own on the home (Organization and WebSite, from SITE_NAME, SITE_URL and
  src/data/organization.json, where the social profiles, the email and the phone the site shows live once); a page adds
  its own with the layout's `structuredData` prop, built with src/utils/structured.ts (`breadcrumb`, `itemList`,
  `faqPage`, `article`, `video`, which writes nothing without a date).
- `OP_SITE=<folder> npm run widths -- accueil` looks at another site with this copy of the scripts (a site not brought
  up to date yet). In op-astro only: after a change to a library component, `npm run rules -- --library`
  (scripts/lib/library.json holds a fingerprint of every version of the library's files, which is how a site knows
  the ones it changed).
- A site prepares its pages before they are looked at in `scripts/site-page.mjs`, when it needs to: a consent choice
  already made, a notice closed, so the pictures show the page. It exports `prepare(page, { name, width, args })`, run
  by the shots and the checks before each page loads.

## Does the repository stand on its own

- `npm run audit`, after `npm run build` (Dec 8, the plan « OP bêta »): what someone who clones the site, builds it and
  deploys it needs, and what a Claude who opens it needs, read from the repository and dist/ without the network. The
  site's own skill written (not the frame); README, LICENSE, the build script, no .env committed; the 404, the sitemap,
  robots.txt; the SEO's failures; every page's language and, with two or more, their links; every picture, video and
  file a page asks for in dist/ or on an https host, none on OP's storage; every form sending somewhere, its fields
  labelled; a <main>, a skip link, every button, link and frame named; every redirect to a page and every address of
  the current site kept; the icons, the initial noted as a placeholder. Exits 1 on a failure; `--json` for the result.
- Run it before the launch and before a site is handed over. `OP_SITE=<folder> npm run audit` looks at another site
  with this copy of the script (its dist/ built first).
