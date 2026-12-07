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
  - How: its path alone, filled, on no ground (no rect, no square of colour), in the colour the logo takes on the
    brand's colour (Sani's white S, Tranter's cream D; Muze's lime M, the logo's colour where it has no ground);
    a square `viewBox` fitted to it, the element's longer side 92 to 96 % of the square, centred (Muze's M: 463 wide in
    a 479 square).
  - Set `brandColor` in op.config.json to the brand's colour, run `npm run favicon`: it writes `public/favicon.svg`
    (the mark, transparent), `favicon.ico` (the same at 32 px, transparent, in its light tab's colour),
    `apple-touch-icon.png` (180 px: the mark in the middle 60 % of the brand's colour, since iOS fills transparency
    with black; `iconGround` in op.config.json for another ground) and, unless one was made by hand, `og-image.jpg`.
  - The share image (Sam, Dec 7: « ça peut être le full logo, sur les couleurs principales du brand »): the whole
    logo (`src/assets/logo/logo.svg`), centred, at most half the width and a third of the height, on the brand's
    colour (`brandColor`, or `shareGround` in op.config.json). On that ground, the iPhone icon's mark and the share
    image's logo keep their colour when it shows (contrast 3 or more); drawn in `currentColor`, or in one colour that
    hardly shows there, they take the colour the brand writes on its own colour (the text of the loader's theme:
    `loaderTheme`, else `.theme-brand`, else the theme whose background is `brandColor`), else the mark's colour, else
    ink or white; a logo of several colours that hardly shows goes on ink or white. No logo yet: the mark, else the
    initial, the same way. A logo kept elsewhere than `src/assets/logo/logo.svg`: `logoFile` in op.config.json names
    it. A share image made by hand is kept (a photo the team chose stays).
  - A share image never shows the site's interface (Sam, Dec 7: « pas de UI du site web dans l'image de partage »,
    Soma's had its nav): never a capture of a page with its nav, a button, a banner or a cursor; a photo of the page's
    own subject (its hero's photo alone, a film's still, a portrait), or the logo on the brand's colour.
  - The tab bar is light or dark, as the browser and the system choose. Where the mark almost vanishes on one (OKLab
    distance under 0.12: ink on a dark tab, a pale tint on a light one), favicon.svg gives it the brand's colour on
    that tab when it shows well there, else ink on a light tab and white on a dark one (`prefers-color-scheme`, scoped
    to the mark) and the script says so; `faviconLight` or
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
