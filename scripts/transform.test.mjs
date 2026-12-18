/* What Sanity holds, read as the files' shape whatever was written there (src/cms/transform.mjs):
   node --test scripts/transform.test.mjs (npm run test:transform). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fromSanity, listFromSanity, toSanity, listToSanity } from "../src/cms/transform.mjs";
import { LANGUAGES } from "../src/cms/model.mjs";

const [OWN, ...OTHERS] = LANGUAGES;
const key = (name, lang) => name + lang.suffix;
const f = (name, kind, extra = {}) => ({ name, kind, ...extra });
const FIELDS = [
  f("title", "lstr"), f("text", "ltxt"), f("pars", "lpars"), f("body", "rich"), f("lbody", "lrich"), f("pic", "img"),
  f("theme", "enum"), f("studios", "tags"), f("lat", "num"), f("visible", "bool"), f("href", "str"), f("note", "txt"),
  f("rows", "objs", { of: [f("name", "lstr"), f("n", "num")] }),
];
const block = (t) => ({ _key: t, _type: "block", style: "normal", markDefs: [], children: [{ _key: "s", _type: "span", marks: [], text: t }] });
const read = (doc, blank = "") => {
  const warned = [];
  const out = fromSanity(FIELDS, doc, { blank, image: (v) => `pic:${v.asset?._ref}`, warn: (line) => warned.push(line) });
  return { out, warned };
};
const loc = (v) => Object.fromEntries(LANGUAGES.map((l) => [l.id, v]));

test("a good document reads as before, and says nothing", () => {
  const doc = { title: loc("Title"), text: loc("Text"), pars: [{ _key: "p1", ...loc("One") }], body: [block("Body")], lbody: loc([block("L")]), pic: { _type: "image", asset: { _ref: "image-1" } },
    theme: "ink", studios: ["a", "b"], lat: 45.5, visible: false, href: "/x", note: "Note", rows: [{ _key: "r1", name: loc("Row"), n: 2 }] };
  const { out, warned } = read(doc);
  assert.deepEqual(warned, []);
  assert.equal(out[key("title", OWN)], "Title");
  assert.deepEqual(out[key("pars", OWN)], ["One"]);
  assert.equal(out.body, "<p>Body</p>");
  assert.equal(out[key("lbody", OWN)], "<p>L</p>");
  assert.equal(out.pic, "pic:image-1");
  assert.deepEqual([out.theme, out.studios, out.lat, out.visible, out.href, out.note], ["ink", ["a", "b"], 45.5, false, "/x", "Note"]);
  assert.deepEqual(out.rows, [{ id: "r1", [key("name", OWN)]: "Row", ...Object.fromEntries(OTHERS.map((l) => [key("name", l), "Row"])), n: 2 }]);
});

test("a text held in a list of one is that text (Dec 18, B.CYCLE: what OP's Edit wrote), in a field and in an item", () => {
  const { out, warned } = read({ title: { ...loc("Title"), [OWN.id]: ["Title"] }, note: ["Note"], rows: [{ _key: "r1", name: { ...loc("Row"), [OWN.id]: ["Row"] } }], body: [[block("Body")]] });
  assert.deepEqual(warned, []);
  assert.equal(out[key("title", OWN)], "Title");
  assert.equal(out.note, "Note");
  assert.equal(out.rows[0][key("name", OWN)], "Row");
  assert.equal(out.body, "<p>Body</p>");
});

test("every field given every sort of thing: never a throw, always the files' sorts, the odd ones left empty and said", () => {
  const ODD = [undefined, null, "word", "", 0, 3, true, false, [], ["a"], ["a", "b"], [1], [[]], [["a"]], [null], {}, { en: 1, fr: ["x"] }, { [OWN.id]: { deep: 1 } }, [block("b")], [[block("b")]], { _type: "image" }, { asset: 3 }, [{ _key: "k" }], [{ _key: "k", name: 3, n: "x" }], "<p>html</p>"];
  for (const fl of FIELDS) {
    for (const odd of ODD) {
      for (const blank of ["", undefined]) {
        let out;
        assert.doesNotThrow(() => { out = read({ [fl.name]: odd }, blank).out; }, `${fl.name} given ${JSON.stringify(odd)}`);
        const say = `${fl.name} given ${JSON.stringify(odd)} → ${JSON.stringify(out)}`;
        const str = (x) => x === undefined || typeof x === "string";
        for (const l of LANGUAGES) {
          assert.ok(str(out[key("title", l)]) && str(out[key("text", l)]) && str(out[key("lbody", l)]), say);
          assert.ok(Array.isArray(out[key("pars", l)]) && out[key("pars", l)].every((p) => typeof p === "string"), say);
        }
        assert.ok(str(out.body) && str(out.pic) && str(out.theme) && str(out.href) && str(out.note), say);
        assert.ok(out.studios === undefined || (Array.isArray(out.studios) && out.studios.every((w) => typeof w === "string")), say);
        assert.ok(out.lat === undefined || Number.isFinite(out.lat), say);
        assert.ok(out.visible === undefined || typeof out.visible === "boolean", say);
        assert.ok(Array.isArray(out.rows) && out.rows.every((r) => r && typeof r === "object" && (r.n === undefined || Number.isFinite(r.n)) && LANGUAGES.every((l) => str(r[key("name", l)]))), say);
      }
    }
  }
  // said once, with the field's name
  const { warned } = read({ title: 3, text: { [OWN.id]: { deep: 1 } }, studios: "a" });
  assert.equal(warned.length, 3);
  assert.match(warned[0], /« title »/);
  assert.match(warned[1], new RegExp(`« text\\.${OWN.id} »`));
});

test("a list: a document that is no document, items that are no list, an item that is no object", () => {
  const list = { type: "care", fields: [f("text", "ltxt")] };
  const ctx = { blank: "", image: () => undefined, warn: () => {} };
  for (const doc of [undefined, null, 3, "x", [], {}, { items: 3 }, { items: "x" }, { items: {} }]) assert.deepEqual(listFromSanity(list, doc, ctx), { items: [] });
  const got = listFromSanity(list, { items: [3, null, "x", ["y"], { _key: "a", text: { [OWN.id]: ["Hello"] } }] }, ctx);
  assert.equal(got.items.length, 1);
  assert.equal(got.items[0].id, "a");
  assert.equal(got.items[0][key("text", OWN)], "Hello");
});

test("there and back still gives the file", () => {
  const list = { type: "care", fields: [f("start", "lstr"), f("theme", "enum"), f("n", "num"), f("on", "bool"), f("tags", "tags")] };
  const json = { items: [{ id: "a", start: "Monthly", ...Object.fromEntries(OTHERS.map((l) => [key("start", l), "Défis"])), theme: "ink", n: 0, on: false, tags: [] }] };
  const ctx = { blank: "", image: () => undefined, warn: (line) => assert.fail(line) };
  assert.deepEqual(listFromSanity(list, listToSanity(list, json, ctx), ctx), json);
  void toSanity;
});
