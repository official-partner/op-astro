// npm run test:seo: how scripts/seo.mjs reads a built page
import { test } from "node:test";
import assert from "node:assert/strict";
import { readPage } from "./seo.mjs";

const page = `<!doctype html><html><head><title>Comedy directors | Studio</title>
<meta name="description" content="A line about the page.">
<meta property="og:image" content="https://example.com/a.jpg">
<script type="application/ld+json">{"@type":"Organization"}</script>
<script>if (a < b) document.write("<h1>no</h1>")</script></head>
<body><h1 class="sr-only">Comedy directors</h1>
<section style="display: none"><h1>Hidden</h1><img src="/x.jpg"></section>
<template><h1>Later</h1></template>
<div aria-hidden="true"><img src="/ball.png"></div>
<img src="/a.jpg" alt="Jane Doe on set"><img src="/deco.svg" alt=""><img src="/bare.jpg">
<a href="#">Testimonials</a><a href="instagram.com/studio">Instagram</a>
<a href="mailto:a@x.com" aria-label="Email Jane Doe">Email</a><a href="/about">About <span>the studio</span></a>
<a href="/work/one"><img src="/one.jpg" alt="One"></a></body></html>`;

test("one visible h1: not in a display:none section, a template or a script", () => {
  assert.equal(readPage(page).h1, 1);
});

test("the head", () => {
  const { head, data } = readPage(page);
  assert.equal(head.title, "Comedy directors | Studio");
  assert.equal(head.description, "A line about the page.");
  assert.equal(head.image, "https://example.com/a.jpg");
  assert.deepEqual(data, [{ "@type": "Organization" }]);
});

test("pictures: hidden ones left out, alt null when missing, empty when decorative", () => {
  const alts = readPage(page).imgs.map((i) => i.alt);
  assert.deepEqual(alts, ["Jane Doe on set", "", null, "One"]);
});

test("links: their accessible name, the aria-label first, a picture's alt inside", () => {
  const links = readPage(page).links;
  assert.deepEqual(links.map((a) => a.name), ["Testimonials", "Instagram", "Email Jane Doe", "About the studio", "One"]);
  assert.equal(links[1].href, "instagram.com/studio");
});
