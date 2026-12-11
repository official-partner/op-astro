/**
 * A list that changes in place: a filter, a sort, another page of results. Every site's filters work this way unless
 * its design says otherwise (Sam, Dec 10, B.Cycle's instructors: « fade out, scroll instantané, puis fade again »):
 *   1. the whole list fades out (--hover-duration, --ease-out), its height kept: nothing moves under the reader;
 *   2. when the reader is deep in it (the list's top, or `top`, above the screen's), the page is put back there at
 *      once, with no glide;
 *   3. the list changes (items hidden or shown, sorted…) and fades back in.
 * With reduced motion, no fade: the jump and the change at once. A second change during the fade replaces the first.
 *
 *   swapList(grid, () => {
 *     for (const card of cards) card.hidden = !fits(card);
 *   }, { top: section });
 *
 * Hide an item with `hidden` and make sure its own display rule yields to it (`.card[hidden] { display: none; }`).
 * The choice itself (the pressed button, its dot) changes at the click, before the list: the reader sees it at once.
 */
import { pageLenis } from "@/utils/smooth-scroll.ts";

const waiting = new WeakMap<HTMLElement, number>();

/** A duration token in ms (« 250ms » or « 0.25s »). */
function ms(name: string): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const n = parseFloat(value);
  if (!Number.isFinite(n)) return 0;
  return value.endsWith("ms") ? n : n * 1000;
}

/** The page at a place at once, with no glide: its top at the screen's top, less its scroll margin. */
export function jumpTo(place: HTMLElement): void {
  const margin = parseFloat(getComputedStyle(place).scrollMarginTop) || 0;
  const y = Math.max(0, place.getBoundingClientRect().top + window.scrollY - margin);
  const lenis = pageLenis();
  if (lenis) lenis.scrollTo(y, { force: true, immediate: true });
  else window.scrollTo({ top: y, behavior: "instant" });
}

export function swapList(list: HTMLElement, change: () => void, options: { top?: HTMLElement } = {}): void {
  const top = options.top ?? list;
  const out = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : ms("--hover-duration");
  const show = () => {
    if (top.getBoundingClientRect().top < 0) jumpTo(top);
    change();
    list.style.opacity = "";
    window.setTimeout(() => {
      if (!waiting.has(list)) list.style.transition = "";
    }, out);
  };
  clearTimeout(waiting.get(list));
  if (!out) {
    waiting.delete(list);
    show();
    return;
  }
  list.style.transition = `opacity ${out}ms var(--ease-out)`;
  list.style.opacity = "0";
  waiting.set(
    list,
    window.setTimeout(() => {
      waiting.delete(list);
      show();
    }, out),
  );
}
