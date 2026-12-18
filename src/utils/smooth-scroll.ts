/**
 * The page's smooth scroll (op.config.json "smoothScroll", on by default: src/components/system/SmoothScroll.astro
 * starts Lenis, and stands it aside on a page with an iframe, under reduced motion and on a touch screen). A
 * script that needs it waits for it here, never on a global:
 *
 *   onLenis((lenis) => lenis.on("scroll", () => …));
 *
 * A site that adds GSAP's ScrollTrigger hands Lenis's frames to GSAP's ticker once, where it registers the plugin:
 *
 *   gsap.registerPlugin(ScrollTrigger);
 *   scrollTriggerWithLenis(gsap, ScrollTrigger);
 *
 * (GSAP loaded from a CDN, as `window.gsap` and `window.ScrollTrigger`, is found on its own.)
 */
import type Lenis from "lenis";

interface Ticker {
  add(callback: (time: number) => void): void;
  remove(callback: (time: number) => void): void;
  lagSmoothing(threshold: number): void;
}
interface Gsap {
  ticker: Ticker;
}
interface ScrollTriggerLike {
  update(): void;
}

let current: Lenis | null = null;
let gsapPair: [Gsap, ScrollTriggerLike] | null = null;
let handTo: ((pair: [Gsap, ScrollTriggerLike]) => void) | null = null;
const waiting = new Set<(lenis: Lenis) => void>();

/** The page's Lenis while the smooth scroll runs, else null. */
export const pageLenis = (): Lenis | null => current;

/** Runs `use` with the page's Lenis, now when it runs, and each time it starts again (the reduced-motion setting
 * turned off). Returns a function that stops waiting. */
export function onLenis(use: (lenis: Lenis) => void): () => void {
  waiting.add(use);
  if (current) use(current);
  return () => waiting.delete(use);
}

/** Lenis's frames on GSAP's ticker, and ScrollTrigger told at each of its scrolls (Lenis's docs, GSAP ScrollTrigger). */
export function scrollTriggerWithLenis(
  gsap: Gsap,
  ScrollTrigger: ScrollTriggerLike,
): void {
  gsapPair = [gsap, ScrollTrigger];
  if (handTo) handTo(gsapPair);
}

/** Drives `lenis` (SmoothScroll.astro): its frames and Astro's page changes. Returns the function that stops it. */
export function syncLenis(lenis: Lenis): () => void {
  current = lenis;
  let frame = 0;
  let ticker: ((time: number) => void) | null = null;
  let gsap: Gsap | null = null;

  const loop = (time: number) => {
    lenis.raf(time);
    frame = requestAnimationFrame(loop);
  };
  frame = requestAnimationFrame(loop);

  handTo = ([g, ScrollTrigger]) => {
    if (gsap) return;
    cancelAnimationFrame(frame);
    gsap = g;
    lenis.on("scroll", () => ScrollTrigger.update());
    ticker = (time) => lenis.raf(time * 1000);
    g.ticker.add(ticker);
    g.ticker.lagSmoothing(0);
  };
  const found = globalThis as unknown as {
    gsap?: Gsap;
    ScrollTrigger?: ScrollTriggerLike;
  };
  if (gsapPair) handTo(gsapPair);
  else if (found.gsap?.ticker && found.ScrollTrigger)
    handTo([found.gsap, found.ScrollTrigger]);

  /* Astro's router: no glide while the page changes; the new page measured, from where the router put it. The glide
     stops when the change starts to show, never at the click (Sam, Dec 18: while the next page loaded, the scroll was
     frozen and nothing moved): once the next page is there, or at the click under the curtain, which leaves then */
  const leaving = (event: Event) => {
    const curtain = document.documentElement.dataset.pageTransition === "curtain";
    if ((event.type === "astro:before-preparation") === curtain) lenis.stop();
  };
  const arrived = () => {
    lenis.resize();
    lenis.start();
  };

  document.addEventListener("astro:before-preparation", leaving);
  document.addEventListener("astro:after-preparation", leaving);
  document.addEventListener("astro:after-swap", arrived);
  waiting.forEach((use) => use(lenis));

  return () => {
    document.removeEventListener("astro:before-preparation", leaving);
    document.removeEventListener("astro:after-preparation", leaving);
    document.removeEventListener("astro:after-swap", arrived);
    cancelAnimationFrame(frame);
    if (gsap && ticker) gsap.ticker.remove(ticker);
    handTo = null;
    lenis.destroy();
    current = null;
  };
}
