# The finishing touches: loading screen, page transitions, smooth scroll

Read before turning one on, changing one, making a custom one, or writing a component's script (the transitions change when a script runs).

## The finishing touches: loading screen, page transitions, smooth scroll
- The page transition and the smooth scroll are in every site from its start (Sam, Dec 7, 2026: « le smooth scroll et
  la transition de page, c'est toujours inclus »): the fade between pages and the medium smooth scroll, nothing to
  turn on. The loading screen stays off until the team asks for it. There is no switch for them in OP System any more
  (its « Expérience » went, Dec 7): the team asks Claude in a conversation, Claude sets op.config.json and logs it in
  PROJECT.md. Each is one key, read by `src/utils/finishes.ts`; a missing key is the default:
  - `"transition"`: `"fade"` (the default: the page fades out, the next fades in), `"slide"` (the page lifts away a
    little, the next rises into place), `"curtain"` (the brand's ground rises over the page while the next one loads,
    then lifts away), `"custom"`; `false` only when the team asks for none; the older `"transitions": true` is
    `"slide"` (src/components/system/PageTransitions.astro, on Astro's `<ClientRouter />`: a page change no longer
    reloads the page; never Barba, which would fight Astro's router). The fade is the start; a transition of the
    brand's own (`"custom"`, or the curtain in its colours) comes when the team has the idea, or when Claude proposes
    one that fits the site.
  - `"smoothScroll"`: `"medium"` (the default), `"light"` or `"strong"` (how long the page glides after the wheel:
    Lenis's lerp, 0.16, 0.1 and 0.065), `true` is `"medium"`; `false` only when the team asks for none;
    `"smoothScrollTouch": true` smooths a touch screen too, off by default (src/components/system/SmoothScroll.astro,
    Lenis, MIT).
  - `"loader"`: `false` (the default), `"logo"` (the site's logo revealed on the brand's ground, below), `"mark"` (the
    site's mark, src/assets/logo/mark.svg, on the page's ground), `"counter"` (a count to 100 at the foot of the
    screen, a line filling under it), `"curtain"` (the brand's ground lifting away whole), `"custom"`; `true` is
    `"logo"` (src/components/system/Loader.astro).
- The logo loader (Sam, Oct 27: « prends le logo du site en SVG et anime-le », never the favicon's mark):
  - the logo is `src/assets/logo/logo.svg`, inlined by Loader.astro, never `mark.svg` nor the favicon. Draw it in
    `fill="currentColor"` (or `stroke`) wherever it has the one colour, so it takes the ground's text colour; a logo of
    several colours keeps them, and its ground is then one they read on. No logo yet: the site's name rises instead.
  - the ground is a theme of base.css: op.config.json `"loaderTheme"` names it (the theme that carries the logo on the
    brand's colour, the one the nav or the footer uses on that ground), else `.theme-brand`, else the theme whose
    `--background` is the swatch of `brandColor`, else `.theme-dark`. Never the page's own ground by default: a white
    cover over a dark hero flashes.
  - the reveal: each shape of the SVG (`path`, `rect`, `polygon`...) is a part that rises into place through the
    logo's own box (a mask, never a fade), left to right by where it starts, `--loader-duration` x 1.2 on
    `--loader-ease`, 60 ms apart (the whole stagger 360 ms at most, however many shapes). It holds 150 ms once the last
    part is in, and until the page is ready; then the parts rise out and the ground lifts away whole
    (`--loader-duration` x 1.2), the page already in place under it: nothing under the cover moves. Its size is
    `--loader-logo-width` (default `clamp(8rem, 6rem + 10vw, 14rem)`), set in base.css when the logo needs another.
  - a logo whose shapes are many small pieces (a pictogram, outlined letters with counters) still reads: the parts are
    ordered by their first point, and the stagger shrinks to fit. A logo that should move otherwise (drawn as a line,
    its symbol before its name) is a `"custom"` loader, the team's words in the request.
- The loading screen covers the page from its first paint (its styles and a short script inline in the head, before
  the stylesheets), holds until the fonts are loaded and the first image in view and shown is decoded (an image in a
  closed menu is not waited for; 600 ms at least, or the system's `--loader-min` when a screen needs its time, 2.5 s at most: `MIN` and `MAX` in its script; the logo's reveal ends
  first; the counter reaches 100 then), then leaves. Once per tab session; `?op-loader`
  in the address plays it every time (to look at it again, and for `npm run shot -- … --loader`). With reduced motion it does not play, unless asked with
  `?op-loader` (then it cuts). Without JS it never shows; if its script fails, its CSS takes it away after 3.5 s. While
  it covers the page, `<html>` has `data-loader="play"`, then `"leave"` as it goes: a page's opening waits for
  `op:loader-leave` on `document` when that attribute says `play`.
- The transitions: the nav holds still (`view-transition-name: site-nav`); with reduced motion fade and slide become a
  short crossfade and the curtain a cut; back and forward cut with the curtain (op-motion: they can be instant). The
  curtain keeps its element across pages (`transition:persist`) and swaps the page under it, at its top.
- The smooth scroll stands aside, page by page, where it would get in the way (Sam, Dec 7: « juste être sûr que
  tout est bien fait à ce niveau-là »):
  - reduced motion: never (it stops when the setting changes);
  - a touch screen, or a window at a phone's width (under 48rem, src/utils/touch.ts): Lenis is not even loaded
    unless `smoothScrollTouch` says so;
  - a page with an iframe that takes the wheel (a map, a form, a booking widget, any embed that scrolls inside): the
    browser's own scroll on that page, also when the iframe comes later (a widget's script, an embed after a click).
    A video player (YouTube, Vimeo, Cloudflare Stream, Wistia, Loom) does not scroll inside: it keeps the smooth
    scroll, Lenis's own rule taking the pointer off the iframe while the page glides. Another embed checked to work
    with it goes in an element with `data-lenis-keep`;
  - a block that scrolls on its own (`overflow: auto` or `scroll` in CSS: the phone menu, a modal's body, a row of
    cards, a table): it scrolls natively while it can, in the direction it can (Lenis's `allowNestedScroll`), then the
    page glides on; a vertical wheel over a row that only scrolls sideways still moves the page. A window
    (`<dialog>`) never moves the page; `data-lenis-prevent` on a block that must never pass the wheel on.
  The browser's own scroll stays underneath (find in page, anchors, the keyboard). It starts once per visit and lives
  across pages with the transitions. A script that needs it waits for it with `onLenis((lenis) => …)`
  (`src/utils/smooth-scroll.ts`), never a global; a site that adds GSAP's ScrollTrigger calls
  `scrollTriggerWithLenis(gsap, ScrollTrigger)` once where it registers the plugin (GSAP from a CDN, `window.gsap`
  and `window.ScrollTrigger`, is found on its own). A component that adds an iframe or a scrolling block checks it
  with the wheel, the smooth scroll on: the page, the block, the page again.
- A custom one, made from the team's words (asked in a conversation with Claude), follows OP's motion
  skill (`get_skill("op-motion")`: one job, transform and opacity, the named durations and eases of base.css, reduced
  motion, no layout shift) and lives in its own file, never in place of the presets:
  - `"loader": "custom"`: `src/components/system/LoaderCustom.astro`, the cover's content (inside `.loader_wrap.custom`,
    whose timing and states stay Loader.astro's), its styles in `<style is:global>` under `@layer components`, keyed on
    `html[data-loader="play"]` and `html[data-loader="leave"]`; its exit as CSS transitions or Web Animations on the
    cover's elements (the cover goes once they end, 2 s at most), started by `data-loader="leave"` or
    `op:loader-leave`; the site's logo from `src/assets/logo/logo.svg` when it shows one, never the favicon;
  - `"transition": "custom"`: `src/components/system/TransitionCustom.astro`, its styles scoped to
    `html[data-page-transition="custom"]` (`::view-transition-old(root)`, `::view-transition-new(root)`, the page
    tokens), and a script on Astro's router events when it covers the page (the curtain's way:
    `astro:before-preparation` and its `loader`, `astro:after-swap`), with a crossfade or a cut under reduced motion.
  Without its file a custom one falls back to the first preset (logo, slide). The timing of all of them is in
  `src/styles/base.css` (`--loader-duration`, `--loader-ease`, `--page-leave-duration`, `--page-leave-ease`,
  `--page-arrive-duration`, `--page-arrive-ease`): they show in OP System's Variables, under Mouvement.
- Check one: `npm run build`, `npm run shot` on the home and another page (reduced motion: the
  page as it ends), and the motion itself frame by frame without reduced motion. The loader: `npm run shot -- / <a
  page> 1440 390 --loader` (every painted frame in `shots/loader/<page>-<width>/`, a contact sheet
  `shots/loader-<page>-<width>.png`, and its timeline: when it covers, on which ground, when it leaves and is gone, the
  layout shift). Read the sheets: the ground from the first painted frame (no white flash), the logo whole and sharp
  at its size, every part in before it leaves, it leaves well before 2.5 s on a fast page, the page under it already
  in place when it lifts (nothing moves after). The transition: a link followed, frame by frame. Nothing blocking
  the first paint.
- With the transitions on, a module script runs once per visit, not once per page. A component's script goes in
  `onPage((signal) => { … })` (`src/utils/page.ts`), never at the top level or on `DOMContentLoaded`; `signal` goes on
  its listeners to `document`, `window` or a media query, and stops its timers and observers. Every component's script
  does it already. After a page change, focus goes to `<main>` and Astro announces the page's title. A link that must
  load the page in full: `data-astro-reload`. A page of another build (a deploy while the visit goes on) is loaded
  whole, never through the router, which would keep the old scripts beside the new ones and run every script twice
  (`src/components/system/SameBuild.astro`: each page says its build in `<meta name="op-build">`).
- A row that slides sideways (a carousel) scrolls sideways only: `overflow-x: auto; overflow-y: hidden`. `overflow-x`
  alone makes the other axis `auto` too, and a card's entrance, a shadow or a focus ring then lets a finger move the
  row up and down (B.Cycle, Dec 9). `npm run rules` (carousel-axis) flags a rule that forgets it.
- The focus ring is the keyboard's (`src/components/system/FocusRing.astro`, in the layout): `<html>` says how the
  page was last used (`data-input="pointer"` or `"key"`), and after a pointer or a finger no ring is drawn, a field
  one types in excepted. The browser's own guess (`:focus-visible`) draws one on a phone in Safari wherever a script
  moves the focus: a dialog's first button as it opens, the button a closed dialog gives the focus back to. A site's
  own ring is on `:focus-visible`, never `:focus` (`npm run rules`, focus-ring); the first key (Tab) brings the ring
  back.
- OP System's review points at an element in a slide with `op:reveal` (op-system's `docs/bridge.md`): the starter's
  Slider goes to the slide that holds it (`src/utils/op-reveal.ts`). A component of the site's that hides content (a
  carousel, custom tabs) does the same on its own root.

## A click that waits (Sam, Dec 18)

A transition that shows both pages (the fade, the slide, a site's own) cannot start before the next page is there. Until
then the site says it heard the click (PageTransitions.astro): the link followed carries `data-page-going` (a site may
give it its pressed look, and keeps its hover look on it), the pointer says the page works and the page takes no
other hover or click (`html[data-page-loading]`: the wheel and the keys still scroll), and past half a second a fine
line runs at the screen's top (`html[data-page-waiting]`); a page that came sooner never shows it. Past eight seconds
the browser loads the page itself. All of it is gone before the transition starts, which plays as it always does.
The smooth scroll stops when the change starts to show, not at the click (src/utils/smooth-scroll.ts). The curtain
leaves at the click and needs no line. Astro's router fetches a page as its link is pointed at or touched, so on the
live site most clicks wait for nothing; the staging's pages are never kept by a cache, so there each click fetches.

## A list that changes: a filter (Sam, Dec 10)
- A filter, a sort or another page of results changes its list in place with `swapList` (`src/utils/swap-list.ts`),
  the starter's way for every site unless its design says otherwise: the whole list fades out on `--hover-duration`,
  its height kept; when the reader is deep in it, the page is put back at its top at once (no glide); then the list
  changes and fades back in. Reduced motion: the jump and the change at once, no fade.
- The choice (the pressed button, its dot, its colour) changes at the click; the list follows. A filter's buttons are
  real `<button>`s with `aria-pressed`, in a `role="group"` named for what it filters, and the whole line of a choice
  is its button (a dot or a mark beside the words is inside it, never a part that cannot be clicked).
- Nothing left: a line in the list's place says so (« No … match these filters. »), never an empty block.


## OP's Edit: texts whole while it is on (Sam, Dec 16)
- In OP's frame the site plays its motion as anywhere else: a reviewer sees what a visitor sees. While one of OP's
  tools picks on the page, OP's bridge writes `data-op-pick` on `<html>` (« text » for Edit, « comment » for
  Comment) and takes it away when the tool stops (op-system, src/bridge-edit.js setInspect). Only Edit changes the
  motion (Sam, 20:07: « pour commenter, je toucherai pas aux animations, juste pour le mode edit »).
- A text cut into pieces would be changed piece by piece: Edit types into the words a script wrapped, and could save
  them. So a script that cuts texts (SplitText: lines, words) or hides texts until they are reached sets itself up
  through `unlessEditing(arm)` (src/utils/op-edit.ts):
  - `arm` sets up what is below the view (what is in view or above it shows as it is, as when the page opens) and
    gives back what undoes it all;
  - when Edit starts, that undo runs at once, in the microtask after the bridge writes the attribute, before Edit's
    first click: every cut undone, every text shown, nothing of the motion left on it (no inline style, the markup as
    written);
  - when Edit ends, or gives way to Comment (the attribute's value changes, it stays), `arm` runs again: nothing in
    view changes (it was read), what is below comes in as the reader reaches it.
- In a script on `withMotion`: `withMotion(signal, () => unlessEditing(() => { …; return () => { … }; }))`, the
  undo also being what reduced motion and leaving the page call. Check it: the page with `data-preview="op"`, a text
  rising; `data-op-pick="comment"` (nothing changes); `data-op-pick="text"` (no piece left, the markup as written,
  every text shown); then « comment » again and the attribute taken away (the texts in view the same, in place and
  shown; what is below hidden again and coming in as the page scrolls). Compare the texts in view, not pixels, on a
  page whose ground moves by itself.
- Outside OP's frame nothing writes the attribute: `arm` runs once, as before.
