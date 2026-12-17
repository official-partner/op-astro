/* OP System's tools on the page (Sam, Dec 16: « en mode edit, on kill les animations de texte »). While a tool of OP's
   app picks on the page (Edit, Comment: OP's bridge writes `data-op-pick` on <html>, « text » or « comment »), every
   text is whole and shown: Edit changes the words as they are written, never a piece a script cut them into, and a
   comment lands on the text, never on a piece that is gone at the next visit. A script that cuts texts into pieces
   (SplitText) or hides them until they are reached sets itself up through `unlessPicking`: `arm` runs now, unless a
   tool picks; when one starts, what `arm` gave back undoes it at once (the cut undone, the texts shown); when it ends,
   `arm` runs again, for what is ahead of the view (nothing in view changes: it was read). Outside OP's frame nothing
   ever writes the attribute: `arm` runs once. docs/finishes.md, OP's tools. */

/** The attribute OP's bridge writes on <html> while one of its tools picks (op-system, src/bridge-edit.js setInspect). */
export const PICKING = "data-op-pick";

/** True while a tool of OP's app picks on the page. */
export const picking = (): boolean => document.documentElement.hasAttribute(PICKING);

/** Runs `arm` unless a tool of OP's app picks, undoes it while one does, runs it again when it ends. Gives back what
 *  stops it all (the watch, and what `arm` set up), for a cleanup (withMotion's, onPage's signal). */
export function unlessPicking(arm: () => (() => void) | void): () => void {
  let undo: (() => void) | null = null;
  const sync = () => {
    if (picking()) {
      undo?.();
      undo = null;
    } else if (!undo) undo = arm() || (() => {});
  };
  // told in the microtask after the bridge writes it, before the tool's first click
  const watch = new MutationObserver(sync);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: [PICKING] });
  sync();
  return () => {
    watch.disconnect();
    undo?.();
    undo = null;
  };
}
