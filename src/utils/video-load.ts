/* What a video may load (Sam, Dec 2, on Curveball: « que les vidéos puissent jouer le plus rapidement possible »,
   « qu'ils ralentissent pas la page »; in the starter since Dec 7, docs/media.md). Pausing a video does not stop its
   download: the browser goes on filling its buffer. Only taking its file away does, which `release` does; `takeBack`
   gives it back. A video whose file is already all in is only paused: it costs nothing more, and plays again at once.
   src/utils/media-load.ts uses them for the Video component; a site's own players (a reel, a film opened whole) use
   them too. */

/** Stops a video's download and frees what it holds; its address stays in data-src for `takeBack`. */
export function release(video: HTMLVideoElement | null | undefined) {
  if (!video) return;
  const src = video.getAttribute("src");
  if (!src) return;
  // a file already all in costs the network nothing more: it only rests, and plays again at once
  if (whole(video)) {
    video.pause();
    return;
  }
  video.dataset.src = src;
  video.pause();
  video.removeAttribute("src");
  video.load();
}

/** Its whole file is in the browser's buffer. */
function whole(video: HTMLVideoElement) {
  const { buffered, duration } = video;
  return Number.isFinite(duration) && duration > 0 && buffered.length === 1 && buffered.start(0) <= 0.1 && buffered.end(0) >= duration - 0.1;
}

/** Gives a released video its address back (it loads again as its preload says). True when it had to. */
export function takeBack(video: HTMLVideoElement | null | undefined) {
  if (!video || video.getAttribute("src") || !video.dataset.src) return false;
  video.src = video.dataset.src;
  return true;
}

/** Every video under the element released: the page or the section is leaving. */
export function releaseAll(root: ParentNode) {
  root.querySelectorAll("video").forEach((video) => release(video));
}
