/* A rich text, as the site's files and pages hold it (a small HTML: <p>, <br>, <strong>, <em>, <a href>, and <ul>,
   <ol>, <li> where the field allows lists) and as Sanity holds it (Portable Text: blocks of spans, a link an
   annotation with its address). Plain JavaScript, no import: the seed and the build read it here, and OP System's
   worker has a copy of it (op-system, worker/portable.js), for OP's Edit, which writes a rich text as HTML.

   htmlToBlocks(html)   the HTML → blocks, with keys that depend on the place only (b1, b1s1, b1l1), so the same HTML
                        gives the same blocks; any tag it does not know is left out, its words kept; a <div> or an
                        <h2> is a paragraph
   blocksToHtml(blocks) the blocks → the HTML; what was not written as one of the kinds above is left out

   blocksToHtml(htmlToBlocks(x)) is x for an HTML written in this form, character for character: the seed's check. */

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" };
const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");
/* Sanity's invisible marks (a preview) are never part of a style, a list's kind or an address */
const plain = (s) => String(s ?? "").replace(/[​-‍﻿]{4,}/g, "");

const BLOCK = new Set(["p", "div", "h1", "h2", "h3", "h4", "h5", "h6", "blockquote", "li"]);
const DECOR = { strong: "strong", b: "strong", em: "em", i: "em" };

/** HTML → Portable Text blocks. */
export function htmlToBlocks(html) {
  const blocks = [];
  let block = null;           // the block being filled
  let list = [];              // the open <ul>/<ol>: "bullet" | "number"
  const marks = [];           // the open decorators and links, innermost last: "strong", "em" or a markDef's key
  const start = () => {
    const key = `b${blocks.length + 1}`;
    block = { _key: key, _type: "block", children: [], markDefs: [], style: "normal" };
    if (list.length) Object.assign(block, { listItem: list[list.length - 1], level: list.length });
    blocks.push(block);
    return block;
  };
  const end = () => {
    if (block && !block.children.some((c) => c.text.trim())) blocks.splice(blocks.indexOf(block), 1);
    block = null;
  };
  const text = (t) => {
    if (!t) return;
    const b = block || start();
    const own = marks.filter((m) => m !== null);
    const last = b.children[b.children.length - 1];
    if (last && last.marks.join(" ") === own.join(" ")) last.text += t;
    else b.children.push({ _key: `${b._key}s${b.children.length + 1}`, _type: "span", marks: own, text: t });
  };
  const tag = /<(\/?)([a-z][a-z0-9]*)\b([^<>]*)>|([^<]+)|</gi;
  for (let m; (m = tag.exec(html)); ) {
    if (m[4] !== undefined || m[0] === "<") {
      const words = decode(m[4] ?? "<");
      // the white space between blocks is the HTML's, not the words'
      if (!block && !words.trim()) continue;
      text(words);
      continue;
    }
    const closing = m[1] === "/", name = m[2].toLowerCase();
    if (!closing && (name === "script" || name === "style" || name === "template")) {
      // what such a tag holds is never words: left out with it
      const close = new RegExp(`</${name}\\s*>`, "gi");
      close.lastIndex = tag.lastIndex;
      tag.lastIndex = close.exec(html) ? close.lastIndex : html.length;
      continue;
    }
    if (name === "br") {
      text("\n");
    } else if (name === "ul" || name === "ol") {
      end();
      if (closing) list.pop();
      else list.push(name === "ul" ? "bullet" : "number");
    } else if (BLOCK.has(name)) {
      end();
      marks.length = 0;
    } else if (DECOR[name]) {
      if (closing) {
        const i = marks.lastIndexOf(DECOR[name]);
        if (i >= 0) marks.splice(i, 1);
      } else marks.push(DECOR[name]);
    } else if (name === "a") {
      if (closing) {
        const i = marks.findLastIndex((k) => k === null || /^b\d+l\d+$/.test(k));
        if (i >= 0) marks.splice(i, 1);
      } else {
        const h = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i.exec(m[3]);
        const href = h ? decode(h[1] ?? h[2] ?? h[3]).trim() : "";
        if (!href) {
          marks.push(null);   // a link without an address: its words alone
          continue;
        }
        const b = block || start();
        const key = `${b._key}l${b.markDefs.length + 1}`;
        b.markDefs.push({ _key: key, _type: "link", href });
        marks.push(key);
      }
    }
  }
  end();
  // a line break at a block's end is the editor's, not the words'
  for (const b of blocks) {
    const last = b.children[b.children.length - 1];
    if (last) last.text = last.text.replace(/\n+$/, "");
    b.children = b.children.filter((c) => c.text !== "");
    b.markDefs = b.markDefs.filter((d) => b.children.some((c) => c.marks.includes(d._key)));
  }
  return blocks;
}

/** Portable Text blocks → HTML. */
export function blocksToHtml(blocks) {
  if (!Array.isArray(blocks)) return "";
  let out = "";
  let open = "";   // the list open around the items: "ul" | "ol" | ""
  for (const b of blocks) {
    if (!b || b._type !== "block" || !Array.isArray(b.children)) continue;
    const item = plain(b.listItem);
    const wrap = item === "bullet" ? "ul" : item === "number" ? "ol" : "";
    if (open && open !== wrap) out += `</${open}>`;
    if (wrap && open !== wrap) out += `<${wrap}>`;
    open = wrap;
    const links = new Map((b.markDefs || []).filter((d) => d && d._type === "link").map((d) => [d._key, plain(d.href)]));
    let inner = "";
    let link = null;   // the markDef key of the open <a>
    for (const c of b.children) {
      if (!c || c._type !== "span" || typeof c.text !== "string") continue;
      const own = (c.marks || []).map(plain);
      const here = own.find((k) => links.has(k)) ?? null;
      if (here !== link) {
        if (link !== null) inner += "</a>";
        if (here !== null) inner += `<a href="${attr(links.get(here))}">`;
        link = here;
      }
      let words = esc(c.text).replace(/\n/g, "<br>");
      if (own.includes("em")) words = `<em>${words}</em>`;
      if (own.includes("strong")) words = `<strong>${words}</strong>`;
      inner += words;
    }
    if (link !== null) inner += "</a>";
    out += wrap ? `<li>${inner}</li>` : `<p>${inner}</p>`;
  }
  if (open) out += `</${open}>`;
  return out;
}
