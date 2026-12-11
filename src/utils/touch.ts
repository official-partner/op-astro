/**
 * A phone, for what moves and what answers the pointer: a touch screen, or a window as narrow as a phone's (under
 * 48rem), whatever points in it (Sam, Dec 10: « si on regarde un site, même sur desktop, mais en view mobile, il
 * devrait être pareil comme sur un téléphone »). A change made for phones is then seen in a computer's browser at a
 * phone's width too, as the team reviews it. There the browser scrolls alone (no Lenis), nothing moves frame by frame
 * from the scroll position (a script trails the finger), and nothing waits for a hover.
 *
 * In CSS the same lines, word for word:
 *   `@media (hover: hover) and (width >= 48rem)`   the hovers, and the motion a script draws from the scroll
 *   `@media (hover: none), (width < 48rem)`         the phone's version
 *   `@media (pointer: coarse), (width < 48rem)`     a fingertip's room around what is tapped
 *
 *   if (matchMedia(TOUCH).matches) …;
 *   const still = matchMedia(STILL);   // reduced motion or a phone: what moves by the scroll stays put
 */
export const TOUCH = "(hover: none), (width < 48rem)";
export const STILL = "(prefers-reduced-motion: reduce), (hover: none), (width < 48rem)";
