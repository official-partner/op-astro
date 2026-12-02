type Slots = {
  has(name: string): boolean;
  render(name: string): Promise<string>;
};

/** Ignores empty and comment-only slots. Used by Button, NavLink, and slotted form, interactive, typography, and wrapper components. */
export async function slotContent(
  slots: Slots,
  name = "default",
): Promise<string> {
  if (!slots.has(name)) return "";
  const html = await slots.render(name);
  // The staging's source markers are comments too (`avb-s:`, `avb-e:`, and `avb-i:`, which says which item of a
  // list a pass of a loop shows). They stay, so OP System knows the item a text belongs to inside a slotted
  // component; every other comment goes, and a slot left with markers alone is still empty. A build without the
  // markers (the live site) has none, and gives what it always gave.
  const kept = html.replace(/<!--(?!avb-[sei]:)[\s\S]*?-->/g, "").trim();
  return kept.replace(/<!--[\s\S]*?-->/g, "").trim() ? kept : "";
}
