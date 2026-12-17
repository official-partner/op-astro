/* OP's Edit on the page (Sam, Dec 16, 19:45: « en mode edit, on kill les animations de texte »; 20:07: « pour
   commenter, je toucherai pas aux animations, juste pour le mode edit »). While Edit is on in OP's app (its bridge
   writes `data-op-pick="text"` on <html>; Comment writes « comment » and changes nothing here), every text is whole and
   shown: Edit changes the words as they are written, never a piece a script cut them into. A script that cuts texts
   into pieces (SplitText) or hides them until they are reached sets itself up through `unlessEditing`: `arm` runs now,
   unless Edit is on; when Edit starts, what `arm` gave back undoes it at once (the cut undone, the texts shown); when
   it ends, `arm` runs again, for what is ahead of the view (nothing in view changes: it was read). Outside OP's frame
   nothing ever writes the attribute: `arm` runs once. docs/finishes.md, OP's Edit. */

/** The attribute OP's bridge writes on <html> while one of its tools picks (op-system, src/bridge-edit.js setInspect),
 *  and the value it holds while Edit does. */
export const PICKING = "data-op-pick";
export const EDIT = "text";

/** True while OP's Edit is on in the page. */
export const editing = (): boolean => document.documentElement.getAttribute(PICKING) === EDIT;

/** Runs `arm` unless OP's Edit is on, undoes it while Edit is on, runs it again when Edit ends (or gives way to
 *  another tool). Gives back what stops it all (the watch, and what `arm` set up), for a cleanup (withMotion's,
 *  onPage's signal). */
export function unlessEditing(arm: () => (() => void) | void): () => void {
  let undo: (() => void) | null = null;
  const sync = () => {
    if (editing()) {
      undo?.();
      undo = null;
    } else if (!undo) undo = arm() || (() => {});
  };
  // told in the microtask after the bridge writes it, before Edit's first click
  const watch = new MutationObserver(sync);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: [PICKING] });
  sync();
  return () => {
    watch.disconnect();
    undo?.();
    undo = null;
  };
}
