# When the pictures and the videos load (Sam, Dec 7: the plan « OP bêta »)
- The browser left alone loads a lazy picture late, often once it is in view: a section arrives empty. The layout's
  MediaLoad (src/utils/media-load.ts) decides instead, on every page:
  - what the first screen shows loads at once, first (a hero's picture: also `loading="eager" fetchPriority="high"`
    on its Img, so it starts before any script);
  - a picture loads, and is decoded, as soon as it is within two screens of the view;
  - once the page has loaded and rests, the rest of its pictures load from the top down, two at a time;
  - on a slow connection or with data saving on, the browser's own lazy loading stays.
- A video (the Video component, `loading="lazy"` by default) shows its still picture (`poster`) like a photo; its
  file loads as it comes within two screens (only once seen on a slow connection), it plays while it is seen (when it
  plays by itself), pauses once it is not, and its file is let go when it is four screens away or the page is left
  (src/utils/video-load.ts, Curveball's rule). Without JavaScript only its still picture shows. The first screen's
  video: `loading="eager"`. A site's own player (a reel, a film opened whole) uses video-load.ts's `release` and
  `takeBack` the same way.
- `npm run media -- <page...> [width...]` opens each page as a phone on 4G gets it (cache empty), says when its first
  screen's pictures all show, reads it for 2 s, then reads it down at a screen a second, counting the pictures that
  come into view with nothing to show. The target is zero. `MEDIA_PACE=3` reads three screens a second (a flick),
  `MEDIA_REST=0` starts at once: a page whose pictures weigh more than the connection carries in that time fails
  there whatever the rule, and says which.
