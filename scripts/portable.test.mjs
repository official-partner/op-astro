/* A rich text there and back (src/cms/portable.mjs): node --test scripts/portable.test.mjs (npm run test:portable). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { blocksToHtml, htmlToBlocks } from "../src/cms/portable.mjs";
import { onlyMarks, richMarks } from "../src/cms/marks.mjs";

const back = (html) => blocksToHtml(htmlToBlocks(html));

test("paragraphs, a link, bold and italic come back as written", () => {
  for (const html of [
    "<p>One.</p><p>Two, <a href=\"/#locations\">here</a>.</p>",
    "<p><strong>Bold</strong> and <em>italic</em> and <a href=\"https://a.com/?x=1&amp;y=2\">a <strong>bold</strong> link</a>.</p>",
    "<p>A line<br>and the next</p>",
    "<ul><li>One</li><li>Two</li></ul><p>After</p><ol><li>First</li></ol>",
    "<p>Fish &amp; chips &lt;3</p>",
  ])
    assert.equal(back(html), html);
});

test("a plain text, without paragraphs, is one paragraph", () => {
  assert.equal(back("Just words, <a href=\"mailto:a@b.c\">mail</a>"), "<p>Just words, <a href=\"mailto:a@b.c\">mail</a></p>");
});

test("what an editor leaves is cleaned: divs, empty paragraphs, a trailing break, unknown tags", () => {
  assert.equal(back("<div>One</div><div><br></div><p>Two<br></p><p><span class=\"x\">Three</span></p>"), "<p>One</p><p>Two</p><p>Three</p>");
  assert.equal(back("<h2>Title</h2><p><b>b</b><i>i</i></p>"), "<p>Title</p><p><strong>b</strong><em>i</em></p>");
});

test("the keys depend on the place only", () => {
  const b = htmlToBlocks("<p>a <a href=\"/x\">b</a></p><p>c</p>");
  assert.deepEqual(b.map((x) => x._key), ["b1", "b2"]);
  assert.deepEqual(b[0].markDefs, [{ _key: "b1l1", _type: "link", href: "/x" }]);
  assert.deepEqual(b[0].children.map((c) => c._key), ["b1s1", "b1s2"]);
});

test("Sanity's invisible marks in a preview never reach a style or an address", () => {
  const mark = "​​​​‌‍​‌";
  const html = blocksToHtml([{ _type: "block", style: "normal", markDefs: [{ _key: "l", _type: "link", href: `/x${mark}` }], children: [{ _type: "span", marks: ["l"], text: `go${mark}` }] }]);
  assert.equal(html, `<p><a href="/x">go${mark}</a></p>`);
});

test("a script or an unsafe address typed in Sanity never reaches the page", () => {
  const html = blocksToHtml(htmlToBlocks("<p>a <a href=\"javascript:alert(1)\">b</a><script>x</script></p>"));
  assert.equal(onlyMarks(html, richMarks()), "<p>a <a>b</a>x</p>");
});
