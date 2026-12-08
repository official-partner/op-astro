/* When the pictures and the videos load (Sam, Dec 7: the plan « OP bêta », « on arrive sur une section et les blocs
   sont vides »; docs/media.md). The browser left alone loads a lazy picture late, often once it is already in view. So:
   - what the first screen shows loads at once, first;
   - a picture loads, and is decoded, as soon as it is within two screens of the view;
   - once the page has loaded and rests, the rest of its pictures load from the top down, two at a time;
   - a video (the Video component) shows its still picture like a photo; its file loads as it comes within two
     screens, it plays while it is seen (when it plays by itself), pauses once it is not, and its file is let go when
     it is far (four screens) or the page is left;
   - on a slow connection or with data saving on, the browser's own lazy loading stays, and a video's file loads only
     once it is seen.
   Started once per visit by the layout (src/components/system/MediaLoad.astro); each page through onPage. */
import { onPage } from "./page.ts";
import { release, releaseAll, takeBack } from "./video-load.ts";

type Connection = { saveData?: boolean; effectiveType?: string };
const slow = () => {
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  return !!connection && (connection.saveData === true || /(^|-)2g$/.test(connection.effectiveType || ""));
};

const IN_FLIGHT = 2;
const AHEAD = "200% 0px 200% 0px";
const FAR = "400% 0px 400% 0px";

// Safari has no requestIdleCallback: a short wait stands in
const idle = (run: () => void) =>
  typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(run, { timeout: 2000 }) : setTimeout(run, 200);

/** Loads a lazy picture now. `sizes="auto"` only holds for a lazy one: its own width takes its place, as the browser
 *  would have measured it, so no larger file is fetched. */
function take(image: HTMLImageElement, first = false) {
  if (image.dataset.opTaken) return;
  image.dataset.opTaken = "1";
  if (/^auto\b/.test(image.getAttribute("sizes") || "")) {
    const width = Math.ceil(image.getBoundingClientRect().width);
    if (width > 0) image.sizes = `${width}px`;
  }
  if (first) image.fetchPriority = "high";
  image.loading = "eager";
  if (!first) image.decode?.().catch(() => {});
}

const inView = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.width > 0 && box.bottom > 0 && box.top < window.innerHeight;
};

function pictures(signal: AbortSignal) {
  const lazy = [...document.querySelectorAll<HTMLImageElement>("img[loading='lazy']")];
  if (!lazy.length) return;
  lazy.filter(inView).forEach((image) => take(image, true));
  const near = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        take(entry.target as HTMLImageElement);
        near.unobserve(entry.target);
      }),
    { rootMargin: AHEAD },
  );
  lazy.forEach((image) => near.observe(image));
  signal.addEventListener("abort", () => near.disconnect());

  let loading = 0;
  const next = () => {
    if (signal.aborted) return;
    while (loading < IN_FLIGHT) {
      const image = lazy.find((candidate) => !candidate.dataset.opTaken);
      if (!image) return;
      take(image);
      if (image.complete) continue;
      loading += 1;
      const done = () => {
        loading -= 1;
        idle(next);
      };
      image.addEventListener("load", done, { once: true, signal });
      image.addEventListener("error", done, { once: true, signal });
    }
  };
  if (document.readyState === "complete") idle(next);
  else window.addEventListener("load", () => idle(next), { once: true, signal });
}

function videos(signal: AbortSignal, ahead: boolean) {
  const list = [...document.querySelectorAll<HTMLVideoElement>("video[data-op-video]")];
  if (!list.length) return;
  const give = (video: HTMLVideoElement) => {
    if (!takeBack(video) && !video.getAttribute("src") && video.dataset.src) video.src = video.dataset.src;
  };
  const play = (video: HTMLVideoElement) => {
    give(video);
    if (video.hasAttribute("data-op-autoplay")) video.play().catch(() => {});
  };
  const near = new IntersectionObserver(
    (entries) => entries.forEach((entry) => entry.isIntersecting && give(entry.target as HTMLVideoElement)),
    { rootMargin: AHEAD },
  );
  const seen = new IntersectionObserver(
    (entries) =>
      entries.forEach((entry) => {
        const video = entry.target as HTMLVideoElement;
        if (entry.isIntersecting) play(video);
        else video.pause();
      }),
    { threshold: 0.01 },
  );
  const far = new IntersectionObserver(
    (entries) => entries.forEach((entry) => !entry.isIntersecting && release(entry.target as HTMLVideoElement)),
    { rootMargin: FAR },
  );
  list.forEach((video) => {
    if (ahead) near.observe(video);
    seen.observe(video);
    far.observe(video);
  });
  document.addEventListener("astro:before-swap", () => releaseAll(document), { once: true, signal });
  signal.addEventListener("abort", () => [near, seen, far].forEach((observer) => observer.disconnect()));
}

export function mediaLoad() {
  onPage((signal) => {
    const ahead = !slow();
    if (ahead) pictures(signal);
    videos(signal, ahead);
  });
}
