// src/cms/typeset.mjs: the words set by the rules of their language. npm run test:typeset
import { test } from "node:test";
import assert from "node:assert/strict";
import { norm, typeset, typesetHtml, typesetFields } from "../src/cms/typeset.mjs";

const N = " "; // no-break space
const T = " "; // thin no-break space
const show = (s) => s.replaceAll(N, "~").replaceAll(T, "^");

test("the rules of a locale", () => {
  assert.equal(norm("en-US"), "en");
  assert.equal(norm("fr-CA"), "fr-CA");
  assert.equal(norm("fr"), "fr-CA");
  assert.equal(norm("fr-FR"), "fr-FR");
  assert.equal(norm("fr-BE"), "fr-FR");
  assert.equal(norm("de-DE"), "");
  assert.equal(typeset("Ein \"Wort\"...", "de"), "Ein \"Wort\"...");
});

test("English", () => {
  const cases = [
    ["Warm plaster walls, low candlelight. A room made to linger in.", "Warm plaster walls, low candlelight. A~room made to linger in."],
    ["It's a place I love", "It’s a~place I~love"],
    ["Dinner, 5:00 PM to 10:00 PM", "Dinner, 5:00~PM to 10:00~PM"],
    ["Sun, Oct 12, 2:00 PM", "Sun, Oct~12, 2:00~PM"],
    ["Opens Sept. 20", "Opens Sept.~20"],
    ["A 45 min class, 5 km away", "A~45~min class, 5~km away"],
    ["Dr. Tranter and St. Louis", "Dr.~Tranter and St.~Louis"],
    ["She said \"come back\" and 'stay'", "She said “come back” and ‘stay’"],
    ["The players' room, the '90s", "The players’ room, the ’90s"],
    ["Wait... really ?", "Wait… really?"],
    ["Two  spaces", "Two spaces"],
    ["Note : ready", "Note: ready"],
  ];
  for (const [given, set] of cases) assert.equal(show(typeset(given, "en-US")), set, given);
});

test("French of Quebec (OQLF)", () => {
  const cases = [
    ["Le vélo qui change la ville", "Le~vélo qui change la~ville"],
    ["Ouvert de 9h30 à 17h", "Ouvert de~9~h~30 à~17~h"],
    ["Un rabais de 25% sur 10 000 $", "Un~rabais de~25~% sur 10^000~$"],
    ["Pourquoi ? Parce que !", "Pourquoi? Parce que!"],
    ["Horaire : lundi", "Horaire~: lundi"],
    ["Il a dit \"bonjour\"", "Il~a~dit «~bonjour~»"],
    ["« texte »", "«~texte~»"],
    ["Le 2ème et la 1ère, etc...", "Le~2e et~la~1re, etc."],
    ["M. Tremblay, le 15 décembre 2026", "M.~Tremblay, le~15~décembre~2026"],
    ["C'est l'été", "C’est l’été"],
  ];
  for (const [given, set] of cases) assert.equal(show(typeset(given, "fr-CA")), set, given);
});

test("French of France", () => {
  assert.equal(show(typeset("Pourquoi ? Parce que !", "fr-FR")), "Pourquoi^? Parce que^!");
  assert.equal(show(typeset("Pourquoi?", "fr-FR")), "Pourquoi^?");
});

test("what is never changed", () => {
  // a link, an address, a phone, a time of day typed with a colon, a year
  for (const s of ["https://soma.com/?a=1", "514 555-1234", "514 555 1234", "Le 13:30", "En 2025 200 personnes"]) {
    assert.equal(typeset(s, "fr-CA").replace(/[ ]/g, " "), s, s);
  }
  assert.equal(typeset("Call 514-555-1234 or visit soma.com/menu", "en-US"), "Call 514-555-1234 or visit soma.com/menu");
  assert.equal(typeset("", "en"), "");
  assert.equal(typeset(undefined, "en"), undefined);
});

test("set twice is set once", () => {
  const samples = {
    "en-US": ["A room made to linger in. It's \"ours\" at 5:00 PM, Oct 12...", "I said 'yes'"],
    "fr-CA": ["Il a dit \"bonjour\" à 9h30 : 25% de rabais ? Oui !", "Le 2ème, « texte », 10 000 $"],
    "fr-FR": ["Pourquoi ? Parce que !"],
  };
  for (const [locale, list] of Object.entries(samples))
    for (const s of list) {
      const once = typeset(s, locale);
      assert.equal(typeset(once, locale), once, `${locale}: ${s}`);
    }
});

test("Sanity's invisible marks stay whole", () => {
  // stega: zero-width characters after the words, in a preview of the drafts
  const marks = "​‌‍﻿​‍";
  const set = typeset(`Low candlelight. A room to linger in ?${marks}`, "en-US");
  assert.ok(set.endsWith(marks));
  assert.equal(show(set.slice(0, -marks.length)), "Low candlelight. A~room to linger in?");
  const fr = typeset(`Horaire :${marks}`, "fr-CA");
  assert.ok(fr.endsWith(marks));
  assert.equal(show(fr.slice(0, -marks.length)), "Horaire~:");
});

test("a rich text: its words, never its tags", () => {
  const html = '<p>A room <a href="/a b?x=\'1\'">for "you"</a>.</p><p>It\'s <strong>a</strong> place</p>';
  assert.equal(
    show(typesetHtml(html, "en-US")),
    '<p>A~room <a href="/a b?x=\'1\'">for “you”</a>.</p><p>It’s <strong>a</strong> place</p>',
  );
  assert.equal(show(typesetHtml('<p>Il a dit à <a href="/a">l\'équipe</a>.</p>', "fr-CA")), '<p>Il~a~dit à~<a href="/a">l’équipe</a>.</p>');
  assert.equal(show(typesetHtml("<p>Call a <strong>chef</strong></p>", "en-US")), "<p>Call a~<strong>chef</strong></p>");
  assert.equal(show(typesetHtml("<p>Une table</p><p>a</p>", "fr-CA")), "<p>Une~table</p><p>a</p>");
});

test("the model's text fields, by language, never a link nor an id", () => {
  const fields = [
    { name: "title", kind: "lstr" },
    { name: "href", kind: "str" },
    { name: "body", kind: "rich" },
    { name: "theme", kind: "enum" },
    { name: "items", kind: "objs", of: [{ name: "label", kind: "str" }, { name: "group", kind: "str" }] },
  ];
  const locales = [
    { id: "fr", suffix: "", locale: "fr-CA" },
    { id: "en", suffix: "En", locale: "en-CA" },
  ];
  const data = {
    title: "Le vélo",
    titleEn: "A bike",
    href: "/a b",
    body: "<p>Il a dit</p>",
    theme: "a b",
    items: [{ id: "a b", label: "La ville", group: "a b" }],
  };
  const out = typesetFields(fields, data, locales, ["group"]);
  assert.equal(show(out.title), "Le~vélo");
  assert.equal(show(out.titleEn), "A~bike");
  assert.equal(out.href, "/a b");
  assert.equal(show(out.body), "<p>Il~a~dit</p>");
  assert.equal(out.theme, "a b");
  assert.equal(show(out.items[0].label), "La~ville");
  assert.equal(out.items[0].group, "a b");
  assert.equal(out.items[0].id, "a b");
  assert.equal(data.title, "Le vélo", "the given object is left as it was");
});
