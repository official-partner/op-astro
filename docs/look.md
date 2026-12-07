# The look, the logo and the favicon

Read before replacing the starter's look with a client's, or touching the logo, the mark or the favicon.

## The look, the logo and the favicon
- The starter wears OP System's look (README.md, What this repository adds): a new site replaces the swatches and the
  themes of `system/site.json` with the client's (same token names; `npm run system` writes base.css), and `src/pages/index.astro` with its own home
  page (then `src/components/system/StarterHome.astro` goes). Nothing of Lumos's own look comes back: no Lumos logo,
  colour or showcase page; its credit stays in README.md and LICENSE only.
- The client's logo goes in `src/assets/logo/logo.svg`: the nav and the footer show it in place of the site's name.
- The mark and the favicon (Sam, Dec 7: the mark on no ground, never a letter on a square of colour). When a client's
  logo is added, draw `src/assets/logo/mark.svg`, the one element the site's icons are made of:
  - What it is, in this order: the logo's first letter when it reads alone at 16 px (that letter's own path cut out of
    the logo's SVG, never a letter set in a font); else a graphic element of the logo (a symbol, a monogram, a
    distinctive shape); else a graphic element of the site the team chooses. A wordmark is never squeezed in whole.
  - How: its path alone, in the logo's own colour or the brand's, filled, on no ground (no rect, no square of colour);
    a square `viewBox` fitted to it, the element's longer side 92 to 96 % of the square, centred (Muze's M: 463 wide in
    a 479 square).
  - Set `brandColor` in op.config.json to the brand's colour, run `npm run favicon`: it writes `public/favicon.svg`
    (the mark, transparent), `favicon.ico` (the same at 32 px, transparent), `apple-touch-icon.png` (180 px: the mark
    in the middle 60 % of a ground, since iOS fills transparency with black; the ground ink or white, whichever the
    mark stands out on more, or `iconGround` in op.config.json) and, unless one was made by hand, `og-image.jpg`.
  - The share image (Sam, Dec 7: « ça peut être le full logo, sur les couleurs principales du brand »): the whole
    logo (`src/assets/logo/logo.svg`), centred, at most half the width and a third of the height, on the brand's
    colour (`brandColor`, or `shareGround` in op.config.json). A logo drawn in `currentColor` takes ink or white,
    whichever stands out more on that ground; a logo whose own colour hardly shows on it (contrast under 3) goes on ink
    or white instead. No logo yet: the mark, else the initial, the same way. A share image made by hand is kept.
  - The tab bar is light or dark, as the browser and the system choose. Where the mark almost vanishes on one (OKLab
    distance under 0.12: ink on a dark tab, a pale tint on a light one), favicon.svg gives it ink on a light tab and
    white on a dark one (`prefers-color-scheme`, scoped to the mark) and the script says so; `faviconLight` or
    `faviconDark` in op.config.json choose that colour instead. Look at the result on both tabs (16 and 32 px), commit
    the icons with the mark.
  - A site with no logo yet: its initial (SITE_NAME), drawn in strokes in `brandColor` (OP's ink by default) on no
    ground, which `prebuild` keeps up to date when the name or `brandColor` changes. A favicon or a social image made
    by hand is never replaced by the build.
  - The initial is a placeholder for the project's first days, never the site's favicon (Sam, Dec 7: « pas prendre
    pour acquis que le favicon est final »). When the build starts (a web design, the logo and the brand's colours
    received, `phase` turned to `"build"`), do a new round: draw `mark.svg` from the logo, set `brandColor`, run
    `npm run favicon`, look at the icons on both tabs and the share image, commit them. Until then every build says
    so (favicon.mjs, at prebuild).
- A site redone keeps the current site's icons (Oct 27, Sam): at a « same » or « redo » project's setup OP System
  copies them from the export into `public/` on `review` (favicon.ico, apple-touch-icon.png, favicon.svg when the site
  has one, else the starter's favicon.svg goes) and writes `"favicon": "site"` in op.config.json; `scripts/favicon.mjs`
  then never writes those three files, and BaseHead links favicon.svg only when it is there. Webflow's default « W » is
  never taken: the starter's stays. site.json says where the favicon comes from (`faviconFrom`: site, generated, hand).
