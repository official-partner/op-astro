/* What a text field's words may hold as HTML, and nothing more (docs/sanity.md, Left in the code; the review of Dec 12).
   A field of src/cms/model.mjs with `marks` (« a », « strong », « em ») is shown with `set:html`, and its value comes
   from Sanity, typed by whoever may edit there: without this, a `<script>` or an `onclick` typed in the Studio, or
   sent through OP's Edit, would run for every visitor. onlyMarks() rebuilds the value: the allowed tags written again
   from nothing (a link keeps its address alone, and only a page's, the web's, an email's or a phone's), every other
   tag dropped, every other « < » made text. A clean value comes back as it is, character for character, so the seed's
   check (there and back) still holds. A field without `marks` is never HTML: Astro writes it as text. */

/** What a rich text (`rich`, `lrich`) may hold: its paragraphs and line breaks always, then its field's marks (a link,
 *  bold and italic when it says none; « ul », « ol » add lists and their items). */
export const RICH_MARKS = ["a", "strong", "em"];
export function richMarks(marks) {
  const own = marks && marks.length ? marks : RICH_MARKS;
  return ["p", "br", ...own, ...(own.includes("ul") || own.includes("ol") ? ["li"] : [])];
}

const SAFE_SCHEME = /^(?:https?|mailto|tel):/i;

/* a link's address, or "" when it is not one a page may hold */
function address(raw) {
  // what a browser would read: no tab, line break or control character, the few entities that could hide a scheme
  const href = String(raw).replace(/[\u0000-\u001f\u007f]/g, "").trim();
  const head = href.split(/[/?#]/)[0];
  if (head.includes("&")) return "";   // « jav&#97;script: »: an entity before the first slash is refused, not decoded
  if (head.includes(":") && !SAFE_SCHEME.test(href)) return "";
  return href.replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** `html` with only the tags `marks` names; any other markup is dropped or made text. */
export function onlyMarks(html, marks) {
  if (typeof html !== "string" || !html.includes("<")) return html;
  const allowed = new Set(marks || []);
  let out = "";
  let last = 0;
  const tag = /<(\/?)([A-Za-z][A-Za-z0-9]*)\b([^<>]*)>/g;
  for (let m; (m = tag.exec(html)); ) {
    out += html.slice(last, m.index).replace(/</g, "&lt;");
    last = m.index + m[0].length;
    const name = m[2].toLowerCase();
    if (!allowed.has(name)) continue;
    if (m[1]) out += `</${name}>`;
    else if (name === "a") {
      const h = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(m[3]);
      const to = h ? address(h[1] ?? h[2]) : "";
      const blank = /\btarget\s*=\s*["']?_blank\b/i.test(m[3]);
      out += to ? `<a href="${to}"${blank ? ' target="_blank" rel="noopener"' : ""}>` : "<a>";
    } else out += `<${name}>`;
  }
  return out + html.slice(last).replace(/</g, "&lt;");
}
