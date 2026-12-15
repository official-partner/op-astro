// The site's system, written from one file (Official Partner, Nov 12, 2026; from the generators written for Tranter on
// Nov 10 and for Curveball on Nov 11, one per site until now).
//
//   npm run system              writes src/styles/base.css from system/site.json (and src/styles/wireframe.css from
//                               system/wireframe.json, the wireframes' system: docs/wireframes.md)
//   npm run system -- --check   says whether base.css is what the system file gives, and exits 1 when it is not
//
// system/site.json holds the values and where they come from; system/reset.css is the reset every site keeps.
// base.css is never edited by hand: a change of the system is a change of the file, then this command. npm run rules
// fails on a base.css that is not what the file gives.
//
// The file, section by section (system/README.md says more):
//
//   scale          { "min": 320, "max": 1440 }: Lumos's one fluid line, each size given as [at min, at max]. Or two
//                  segments, for a site drawn at one computer width: { "phone": 390, "tabletMax": 1023,
//                  "desktopMin": 1024, "reference": 1728 }, each size given as [phone, tablet, computer]. From
//                  desktopMin to the reference width everything scales as one piece (each -min is the computer's
//                  value x desktopMin / reference, computed here, never typed); below, phone to tablet.
//   swatches       the colours, by the names the designer gives them: the only place a hex lives.
//   type           primitives (families, weights), letterSpacing, lineHeight, and styles: each text style with its
//                  size and its properties. A style's "floor" (px) is the size it never goes under. Its "strong"
//                  and "em" say what bold and italic look like in it (a rich title's other weight, its accent):
//                  { "font-weight": "var(--primary-bold)" }, written as --h2-strong-font-weight and a rule for
//                  <strong> and <b> (<em> and <i>) inside the style.
//   borders, radius, maxWidth, nav          their tokens, as written.
//   motion         durations and eases under OP's names, the same on every site (OP's skill op-motion), plus what
//                  the starter's own components read. "more" adds a site's own.
//   layout         site-margin, site-gutter and the columns per screen [phone, tablet, computer].
//   space, sectionSpace, fluid              the scale of spaces; fluid holds a site's other sizes (a logo, a marker).
//   roles          a relation the design repeats, pointing at a step: { "space-media": { "ref": "space-3",
//                  "job": "an image and its first text", "phone": "space-2" } }.
//   groups         a site's own tokens, as written: [{ "title": "Tones", "set": { "tone-muted": "50%" } }].
//                  A token whose phone value differs says it: "band-air": { "value": "40svh", "phone": "6rem" }
//                  (written under the tablet, with the roles that change there).
//   themes         each theme: its selectors, its colour scheme, its roles in groups.
//   decisions      what the team decided, each with its date and who: kept here, not written in the CSS.
//
// A value may carry where it comes from: "ink": { "value": "#141413", "from": "brand guide" }.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FILE = "system/site.json";
const RESET = "system/reset.css";
const SHEET = "src/styles/base.css";

const num = (x) => String(Number(Number(x).toFixed(3)));
const valueOf = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? v.value : v;
const clamp = (n) =>
  `clamp(var(--${n}-min) / 16 * 1rem, ((var(--${n}-min) - ((var(--${n}-max) - var(--${n}-min)) / (var(--viewport-max) - var(--viewport-min)) * var(--viewport-min))) / 16 * 1rem + ((var(--${n}-max) - var(--${n}-min)) / (var(--viewport-max) - var(--viewport-min))) * 100vw), var(--${n}-max) / 16 * 1rem)`;
const STYLE_ORDER = [
  "text-main",
  "text-small",
  "text-large",
  "display",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
];
// What a text style's bold and italic may say (its "strong" and "em"): how the marked words look, nothing of the line.
const MARK_PROPS = [
  ["font-family", "font-family"],
  ["font-weight", "font-weight"],
  ["font-style", "font-style"],
  ["color", "color"],
  ["letter-spacing", "letter-spacing"],
  ["font-variation-settings", "font-variation"],
];
const MARKS = [
  ["strong", ":is(strong, b)"],
  ["em", ":is(em, i)"],
];
const STYLE_PROPS = [
  ["font-family", "font-family"],
  ["font-size", null],
  ["font-weight", "font-weight"],
  ["line-height", "line-height"],
  ["letter-spacing", "letter-spacing"],
  ["text-transform", "text-transform"],
  ["text-wrap", "text-wrap"],
  ["font-variation-settings", "font-variation"],
  ["font-feature-settings", "font-feature"],
];

// base.css, as the system file gives it
export function generate(system, reset) {
  const two = system.scale?.reference !== undefined; // two segments: phone to tablet, then the computer as one piece
  const scale = system.scale ?? { min: 320, max: 1440 };
  const out = [];
  const w = (line = "") => out.push(line);
  const set = (object, name = (k) => k) => {
    for (const [k, v] of Object.entries(object ?? {}))
      w(`  --${name(k)}: ${valueOf(v)};`);
  };
  // every size with two or three values: its token, then its two ends on the first segment
  const sizes = [];
  const fluid = (name, values) => {
    const v = valueOf(values);
    if (two && v.length !== 3)
      throw new Error(
        `${FILE}: ${name} needs three values on a two-segment scale (phone, tablet, computer), it has ${v.length}`,
      );
    if (!two && v.length !== 2)
      throw new Error(
        `${FILE}: ${name} needs two values (at ${scale.min} and at ${scale.max}), it has ${v.length}`,
      );
    sizes.push([name, v]);
    w(`  --${name}: ${clamp(name)};`);
    w(`  --${name}-min: ${num(v[0])};`);
    w(`  --${name}-max: ${num(v[1])};`);
  };
  const type = system.type ?? {};
  const styles = Object.entries(type.styles ?? {});
  const motion = system.motion ?? {};

  w("/* Design tokens */");
  w(":root {");
  w("  /* Swatches */");
  set(system.swatches);
  w();
  w("  /* Typography primitives */");
  set(type.primitives);
  w();
  w("  /* Letter spacing */");
  set(type.letterSpacing, (k) => `letter-spacing-${k}`);
  w();
  w("  /* Line height */");
  set(type.lineHeight, (k) => `line-height-${k}`);
  w();
  w("  /* Borders & focus */");
  set(system.borders);
  w();
  w(
    "  /* Motion: OP's named durations and curves, the same on every site (OP's skill op-motion). What answers the",
  );
  w(
    "     person (a hover, a press, a menu) is on the out curve; what is watched (a heading, a reveal, a page) on the",
  );
  w(
    "     arrive curve. A component names one of these, never a raw duration or curve. */",
  );
  for (const [k, v] of Object.entries(motion.durations ?? {}))
    w(`  --${k}-duration: ${num(valueOf(v))}ms;`);
  for (const [k, v] of Object.entries(motion.eases ?? {}))
    w(`  --ease-${k}: ${valueOf(v)};`);
  w();
  w(
    "  /* What the starter's own components read: a hover, an opening, the loading screen, a page leaving and the next",
  );
  w("     one arriving */");
  w("  --hover-ease: var(--ease-out);");
  w("  --open-ease: var(--ease-out);");
  w(`  --loader-duration: ${num(motion.loader ?? 600)}ms;`);
  w("  --loader-ease: var(--ease-arrive);");
  w(`  --page-leave-duration: ${num(motion.pageLeave ?? 450)}ms;`);
  w("  --page-leave-ease: var(--ease-out);");
  w(`  --page-arrive-duration: ${num(motion.pageArrive ?? 800)}ms;`);
  w("  --page-arrive-ease: var(--ease-arrive);");
  set(motion.more);
  w();
  w("  /* Radius */");
  set(system.radius);
  w();
  w(
    two
      ? "  /* Fluid scale range: a phone to a tablet here, the computer in the media block below */"
      : "  /* Fluid scale range */",
  );
  w(`  --viewport-min: ${num(two ? scale.phone : scale.min)};`);
  w(`  --viewport-max: ${num(two ? scale.tabletMax : scale.max)};`);
  w();
  w("  /* Max width */");
  set(system.maxWidth);
  w();
  w("  /* Nav */");
  set(system.nav);
  for (const group of system.groups ?? []) {
    w();
    w(`  /* ${group.title} */`);
    set(group.set);
  }
  w();
  w("  /* Typography styles */");
  styles.forEach(([name, style], i) => {
    if (i) w();
    fluid(name, style.size);
    for (const [k, v] of Object.entries(style))
      if (!["size", "floor", "from", "why", "strong", "em"].includes(k))
        w(`  --${name}-${k}: ${valueOf(v)};`);
    for (const [mark] of MARKS)
      for (const [, key] of MARK_PROPS)
        if (style[mark]?.[key] !== undefined)
          w(`  --${name}-${mark}-${key}: ${valueOf(style[mark][key])};`);
  });
  w();
  w("  /* Site layout */");
  const layout = system.layout ?? {};
  for (const name of ["site-margin", "site-gutter"]) {
    if (layout[name] === undefined) continue;
    fluid(name, layout[name]);
    w();
  }
  w("  --site-width: calc(100% - var(--site-margin) * 2);");
  w();
  w(
    "  /* The layout grid's columns, one value per screen: a phone here, a tablet and a computer in the media blocks below.",
  );
  w(
    "     The grid's only name: OP System's « Grille » draws it, a page's grid uses it (repeat(var(--site-columns), …)). */",
  );
  const columns = layout.columns ?? [4, 8, 12];
  w(`  --site-columns: ${columns[0]};`);
  w();
  w("  /* Spacing */");
  for (const [k, v] of Object.entries(system.space ?? {})) fluid(k, v);
  if (Object.keys(system.sectionSpace ?? {}).length) w();
  for (const [k, v] of Object.entries(system.sectionSpace ?? {}))
    fluid(`section-space-${k}`, v);
  if (Object.keys(system.fluid ?? {}).length) {
    w();
    w("  /* Sizes */");
    for (const [k, v] of Object.entries(system.fluid)) fluid(k, v);
  }
  const roles = Object.entries(system.roles ?? {});
  if (roles.length) {
    w();
    w(
      "  /* Role tokens: one relation each, pointing at a step of the scale (change the step, every use follows) */",
    );
    for (const [k, r] of roles) w(`  --${k}: var(--${r.ref});`);
  }
  const floors = styles.filter(([, s]) => s.floor !== undefined);
  if (floors.length) {
    w();
    w(
      "  /* Floors: a text read stops shrinking here (max() in its text style) */",
    );
    for (const [k, s] of floors)
      w(`  --${k}-floor: ${num(valueOf(s.floor) / 16)}rem;`);
  }
  w("}");
  w();

  const phoneRoles = roles.filter(([, r]) => r.phone);
  // a site's own token with a value of its own on a phone
  const phoneSet = (system.groups ?? []).flatMap((group) =>
    Object.entries(group.set ?? {}).filter(
      ([, v]) => v !== null && typeof v === "object" && !Array.isArray(v) && v.phone !== undefined,
    ),
  );
  if (phoneRoles.length || phoneSet.length) {
    w(
      "/* A phone: the role tokens that point at another step under the tablet, and the site's tokens of its own there */",
    );
    w("@media (width < 48rem) {");
    w("  :root {");
    for (const [k, r] of phoneRoles) w(`    --${k}: var(--${r.phone});`);
    for (const [k, v] of phoneSet) w(`    --${k}: ${v.phone};`);
    w("  }");
    w("}");
    w();
  }
  w(
    "/* The grid's columns on a tablet (from 48rem) and a computer (from 64rem): Lumos's Grid breakpoints */",
  );
  w("@media (width >= 48rem) {");
  w("  :root {");
  w(`    --site-columns: ${columns[1]};`);
  w("  }");
  w("}");
  w();
  if (two)
    w(
      `/* The computer, ${scale.desktopMin} to ${scale.reference}: everything scales with the grid. Each -min is its -max x ${scale.desktopMin} / ${scale.reference}. */`,
    );
  w("@media (width >= 64rem) {");
  w("  :root {");
  w(`    --site-columns: ${columns[2]};`);
  if (two) {
    w(`    --viewport-min: ${num(scale.desktopMin)};`);
    w(`    --viewport-max: ${num(scale.reference)};`);
    for (const [name, v] of sizes) {
      w(
        `    --${name}-min: ${num((v[2] * scale.desktopMin) / scale.reference)};`,
      );
      w(`    --${name}-max: ${num(v[2])};`);
    }
  }
  w("  }");
  w("}");
  w();

  w("/* Color themes */");
  for (const theme of system.themes ?? []) {
    w(`${theme.selectors.join(",\n")} {`);
    if (theme.scheme) {
      w(`  color-scheme: ${theme.scheme};`);
      w();
    }
    theme.roles.forEach((group, i) => {
      if (i) w();
      set(group);
    });
    w("}");
    w();
  }
  w(":root,");
  w('[class*="theme-"] {');
  w("  background-color: var(--background);");
  w("  color: var(--text);");
  w("}");
  w();
  w(reset.replace(/\s+$/, ""));
  w();

  w("/* Text styles */");
  const ordered = [
    ...STYLE_ORDER.filter((n) => type.styles?.[n]),
    ...styles.map(([n]) => n).filter((n) => !STYLE_ORDER.includes(n)),
  ];
  for (const name of ordered) {
    const style = type.styles[name];
    const cls = name.replace(/^text-/, "");
    if (name === "text-main") w("body,");
    if (/^h[1-6]$/.test(name)) w(`${name},`);
    w(`.text-style-${cls} {`);
    for (const [prop, key] of STYLE_PROPS) {
      if (key === null)
        w(
          style.floor !== undefined
            ? `  font-size: max(var(--${name}-floor), var(--${name}));`
            : `  font-size: var(--${name});`,
        );
      else if (style[key] !== undefined) w(`  ${prop}: var(--${name}-${key});`);
    }
    w(`  --_margin-top: var(--${name}-margin-top);`);
    w(`  --_margin-bottom: var(--${name}-margin-bottom);`);
    w("}");
    w();
    // its bold and its italic, when the style says what they look like (a rich title: docs/content.md, Rich titles)
    for (const [mark, selector] of MARKS) {
      const said = MARK_PROPS.filter(([, key]) => style[mark]?.[key] !== undefined);
      if (!said.length) continue;
      if (/^h[1-6]$/.test(name)) w(`${name} ${selector},`);
      w(`.text-style-${cls} ${selector} {`);
      for (const [prop, key] of said) w(`  ${prop}: var(--${name}-${mark}-${key});`);
      w("}");
      w();
    }
  }
  w("/* Text trim */");
  w("h1,");
  w("h2,");
  w("h3,");
  w("h4,");
  w("h5,");
  w("h6,");
  w("p,");
  w('[class*="text-style-"] {');
  w("  text-box: trim-both cap alphabetic;");
  w("}");
  return `${out.join("\n")}\n`;
}

// ------------------------------------------------------------------ the wireframes' system (Nov 30; docs/wireframes.md)
// system/wireframe.json holds the wireframes' values, the same on every OP site; src/styles/wireframe.css is written
// from it, as base.css is from site.json. Only WireframeLayout.astro loads it, never a page of the site. A size is
// [at the phone, at the computer]: a clamp() between the two widths of its "scale".
const WF_FILE = "system/wireframe.json";
const WF_SHEET = "src/styles/wireframe.css";
export function generateWireframe(wf, site = null) {
  const { phone = 390, computer = 1440 } = wf.scale ?? {};
  const rem = (px) => `${num(px / 16)}rem`;
  const size = (pair) => {
    const [a, b] = Array.isArray(pair) ? pair : [pair, pair];
    if (a === b) return rem(a);
    const slope = (b - a) / (computer - phone);
    const base = a - slope * phone;
    return `clamp(${rem(Math.min(a, b))}, ${rem(base)} + ${num(slope * 100)}vw, ${rem(Math.max(a, b))})`;
  };
  const out = [];
  const w = (line = "") => out.push(line);
  w(`/* The wireframes' system, version ${wf.version ?? "0"}: written from ${WF_FILE} by npm run system, never by hand.`);
  w("   Loaded by src/layouts/WireframeLayout.astro only: a wireframe never wears the site's look (docs/wireframes.md). */");
  w();
  const font = wf.font ?? {};
  for (const [weight, file] of Object.entries(font.files ?? {})) {
    w("@font-face {");
    w(`  font-family: "${font.family}";`);
    w(`  src: url("${file}") format("woff2");`);
    w(`  font-weight: ${weight};`);
    w("  font-style: normal;");
    w("  font-display: swap;");
    w("}");
    w();
  }
  w("@layer wf-base, wf-parts;");
  w();
  w(":root {");
  w("  /* Colours */");
  for (const [k, v] of Object.entries(wf.colors ?? {})) w(`  --wf-${k}: ${valueOf(v)};`);
  w();
  w("  /* Type: one family, four styles */");
  w(`  --wf-font: "${font.family}", ${font.fallback ?? "sans-serif"};`);
  for (const [k, v] of Object.entries(wf.text ?? {})) {
    w(`  --wf-${k}-size: ${size(v.size)};`);
    w(`  --wf-${k}-line: ${size(v.line)};`);
    w(`  --wf-${k}-weight: ${v.weight ?? 400};`);
  }
  w();
  w("  /* Space */");
  for (const [k, v] of Object.entries(wf.space ?? {})) w(`  --wf-${k}: ${size(valueOf(v))};`);
  w();
  w("  /* Sizes */");
  for (const [k, v] of Object.entries(wf.sizes ?? {})) w(`  --wf-${k}: ${size(valueOf(v))};`);
  w();
  // the grid (Dec 1, Sam: « tout aligné avec la grille »): the site's own columns, margin and gutter (site.json layout,
  // on the site's scale), so a wireframe sits on the columns OP System's Grille draws; wireframe.json's when the site
  // has none. The names the Grille reads (--site-*) say the same.
  const grid = wf.grid ?? {};
  const layout = site?.layout ?? {};
  const sMin = site?.scale?.min ?? 320, sMax = site?.scale?.max ?? 1440;
  const siteSize = (pair) => {
    const [a, b] = Array.isArray(pair) ? pair : [pair, pair];
    if (a === b) return rem(a);
    const slope = (b - a) / (sMax - sMin);
    return `clamp(${rem(Math.min(a, b))}, ${rem(a - slope * sMin)} + ${num(slope * 100)}vw, ${rem(Math.max(a, b))})`;
  };
  const columns = Array.isArray(layout.columns) && layout.columns.length === 3 ? layout.columns : grid.columns ?? [4, 8, 12];
  const spans = (key, at) => (Array.isArray(grid[key]) ? grid[key][at] : grid[key]) ?? null;
  w("  /* The grid: the site's columns, margin and gutter (system/site.json), the Grille's */");
  w(`  --wf-margin: ${siteSize(layout["site-margin"] ?? grid.margin ?? [16, 48])};`);
  w(`  --wf-gutter: ${siteSize(layout["site-gutter"] ?? grid.gutter ?? [16, 32])};`);
  w(`  --wf-columns: ${columns[0]};`);
  w(`  --wf-head-span: ${spans("head", 0) ?? columns[0]};`);
  w(`  --wf-label-span: ${spans("label", 0) ?? 2};`);
  w(`  --wf-value-start: ${(spans("label", 0) ?? 2) + 1};`);
  w("  --wf-page-pad: var(--wf-margin);");
  w("  --site-margin: var(--wf-margin);");
  w("  --site-gutter: var(--wf-gutter);");
  w("  --site-columns: var(--wf-columns);");
  w();
  w("  /* Radius */");
  for (const [k, v] of Object.entries(wf.radius ?? {})) w(`  --wf-radius-${k}: ${rem(valueOf(v))};`);
  w();
  w("  /* Motion: fades only, on OP's curves */");
  const motion = wf.motion ?? {};
  w(`  --wf-fade: ${num(valueOf(motion.fade) ?? 250)}ms;`);
  for (const k of ["page-out", "page-in", "back-out", "back-in"]) if (motion[k]) w(`  --wf-${k}: ${num(valueOf(motion[k]))}ms;`);
  w(`  --wf-ease: ${valueOf(motion.ease) ?? "ease-out"};`);
  if (motion["ease-in"]) w(`  --wf-ease-in: ${valueOf(motion["ease-in"])};`);
  w();
  w("  /* Layers */");
  for (const [k, v] of Object.entries(wf.layers ?? {})) w(`  --wf-layer-${k}: ${v};`);
  w();
  w("  /* The bar's height: what a link to a section clears */");
  w("  --wf-nav-height: calc(var(--wf-control) + var(--wf-space-3) * 2 + var(--wf-line-width));");
  w("}");
  w();
  w("/* Less motion asked: no fade anywhere */");
  w("@media (prefers-reduced-motion: reduce) {");
  w("  :root {");
  w("    --wf-fade: 0ms;");
  w("  }");
  w("}");
  w();
  w("/* The grid's columns on a tablet and a computer (Lumos's Grid breakpoints, as base.css) */");
  (grid.at ?? ["48rem", "64rem"]).forEach((at, i) => {
    w(`@media (width >= ${at}) {`);
    w("  :root {");
    w(`    --wf-columns: ${columns[i + 1]};`);
    if (spans("head", i + 1) !== null) w(`    --wf-head-span: ${spans("head", i + 1)};`);
    if (spans("label", i + 1) !== null) {
      w(`    --wf-label-span: ${spans("label", i + 1)};`);
      w(`    --wf-value-start: ${spans("label", i + 1) + 1};`);
    }
    w("  }");
    w("}");
  });
  w();
  w("/* A change of page: the browser's own cross-document fade (no router, no script); the bar holds still */");
  w("@view-transition {");
  w("  navigation: auto;");
  w("}");
  w("@media (prefers-reduced-motion: reduce) {");
  w("  @view-transition {");
  w("    navigation: none;");
  w("  }");
  w("}");
  if (motion["page-out"] && motion["page-in"]) {
    // the page leaves, then the next shows (not a cross-fade: one is gone before the other comes, Sam Dec 1: « qu'on le
    // voie un peu plus »); Close, typed « wf-back » by the layout's script, slower
    w("::view-transition-group(*) {");
    w("  animation-duration: var(--wf-page-in);");
    w("}");
    w("::view-transition-old(root) {");
    w("  animation: var(--wf-page-out) var(--wf-ease-in) both wf-page-out;");
    w("}");
    w("::view-transition-new(root) {");
    w("  animation: var(--wf-page-in) var(--wf-ease) var(--wf-page-out) both wf-page-in;");
    w("}");
    w("html:active-view-transition-type(wf-back)::view-transition-old(root) {");
    w("  animation-duration: var(--wf-back-out);");
    w("}");
    w("html:active-view-transition-type(wf-back)::view-transition-new(root) {");
    w("  animation-duration: var(--wf-back-in);");
    w("  animation-delay: var(--wf-back-out);");
    w("}");
    w("@keyframes wf-page-out {");
    w("  to {");
    w("    opacity: 0;");
    w("  }");
    w("}");
    w("@keyframes wf-page-in {");
    w("  from {");
    w("    opacity: 0;");
    w("  }");
    w("}");
    w("@media (prefers-reduced-motion: reduce) {");
    w("  ::view-transition-old(root),");
    w("  ::view-transition-new(root) {");
    w("    animation: none;");
    w("  }");
    w("}");
  } else {
    w("::view-transition-group(*),");
    w("::view-transition-old(*),");
    w("::view-transition-new(*) {");
    w("  animation-duration: var(--wf-fade);");
    w("  animation-timing-function: var(--wf-ease);");
    w("}");
  }
  w();
  w("@layer wf-base {");
  w("  *,");
  w("  *::before,");
  w("  *::after {");
  w("    box-sizing: border-box;");
  w("  }");
  w("  html {");
  w("    -webkit-text-size-adjust: 100%;");
  w("  }");
  w("  /* a link to a section lands it under the bar (on the section, not the page: a focus in the sticky bar never");
  w("     scrolls the page) */");
  w("  .wf-main [id] {");
  w("    scroll-margin-top: var(--wf-nav-height);");
  w("  }");
  w("  @media (prefers-reduced-motion: no-preference) {");
  w("    html {");
  w("      scroll-behavior: smooth;");
  w("    }");
  w("  }");
  w("  body {");
  w("    margin: 0;");
  w("    background: var(--wf-ground);");
  w("    color: var(--wf-ink);");
  w("    font-family: var(--wf-font);");
  w("    font-size: var(--wf-body-size);");
  w("    line-height: var(--wf-body-line);");
  w("    font-weight: var(--wf-body-weight);");
  w("    -webkit-font-smoothing: antialiased;");
  w("  }");
  w("  h1, h2, h3, h4, h5, h6, p, ul, ol, li, figure, blockquote, dl, dd, fieldset {");
  w("    margin: 0;");
  w("    padding: 0;");
  w("  }");
  w("  ul, ol {");
  w("    list-style: none;");
  w("  }");
  w("  fieldset {");
  w("    border: 0;");
  w("    min-width: 0;");
  w("  }");
  w("  a {");
  w("    color: inherit;");
  w("    text-decoration: none;");
  w("  }");
  w("  button, input, textarea, select {");
  w("    font: inherit;");
  w("    color: inherit;");
  w("    margin: 0;");
  w("  }");
  w("  button {");
  w("    background: none;");
  w("    border: 0;");
  w("    padding: 0;");
  w("    cursor: pointer;");
  w("  }");
  w("  :focus-visible {");
  w("    outline: var(--wf-mark-width) solid var(--wf-ink);");
  w("    outline-offset: var(--wf-mark-width);");
  w("  }");
  w();
  w("  /* The four text styles: the only type a wireframe has */");
  for (const k of Object.keys(wf.text ?? {})) {
    w(`  .wf-text-${k} {`);
    w(`    font-size: var(--wf-${k}-size);`);
    w(`    line-height: var(--wf-${k}-line);`);
    w(`    font-weight: var(--wf-${k}-weight);`);
    if (k === "small") w("    color: var(--wf-quiet);");
    w("  }");
  }
  w("  .wf-quiet {");
  w("    color: var(--wf-quiet);");
  w("  }");
  w();
  w("  /* A column of parts, close together: a card's lines, a head, a group of links */");
  w("  .wf-stack {");
  w("    display: flex;");
  w("    flex-direction: column;");
  w("    gap: var(--wf-space-2);");
  w("  }");
  w();
  w("  /* A row of buttons or words */");
  w("  .wf-acts {");
  w("    display: flex;");
  w("    flex-wrap: wrap;");
  w("    align-items: center;");
  w("    gap: var(--wf-space-2);");
  w("  }");
  w();
  w("  /* The two marks (Sam, Nov 30, Q1): what we suggest or the client decides, dotted; lorem, on orange, in ink */");
  w("  .wf-proposed,");
  w("  .wf-decide {");
  w("    text-decoration-line: underline;");
  w("    text-decoration-style: dotted;");
  w("    text-decoration-color: var(--wf-proposed);");
  w("    text-decoration-thickness: var(--wf-mark-width);");
  w("    text-underline-offset: var(--wf-mark-offset);");
  w("  }");
  w("  .wf-write {");
  w("    background: var(--wf-pending);");
  w("    color: var(--wf-ink);");
  w("    box-shadow: 0 0 0 var(--wf-mark-width) var(--wf-pending);");
  w("    border-radius: var(--wf-radius-tiny);");
  w("    -webkit-box-decoration-break: clone;");
  w("    box-decoration-break: clone;");
  w("  }");
  w();
  w("  /* What a filter leaves out, a closed part: gone, whatever display its part gives it */");
  w("  [hidden] {");
  w("    display: none !important;");
  w("  }");
  w();
  w("  /* Read by a screen reader, not shown */");
  w("  .wf-sr {");
  w("    position: absolute;");
  w("    width: 1px;");
  w("    height: 1px;");
  w("    overflow: hidden;");
  w("    clip-path: inset(50%);");
  w("    white-space: nowrap;");
  w("  }");
  w("}");
  return `${out.join("\n")}\n`;
}
export function wireframeFromFiles(root) {
  let text;
  try {
    text = readFileSync(path.join(root, WF_FILE), "utf8");
  } catch {
    return null;
  }
  let site = null;
  try {
    site = JSON.parse(readFileSync(path.join(root, FILE), "utf8"));
  } catch {
    site = null;
  }
  return generateWireframe(JSON.parse(text), site);
}

// What the site's files give, or null when the site has no system file (a site made before it)
export function fromFiles(root) {
  let text;
  try {
    text = readFileSync(path.join(root, FILE), "utf8");
  } catch {
    return null;
  }
  const reset = readFileSync(path.join(root, RESET), "utf8");
  return generate(JSON.parse(text), reset);
}

const main = () => {
  const root = path.resolve(process.env.OP_SITE || path.join(HERE, ".."));
  let css;
  try {
    css = fromFiles(root);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (css === null) {
    console.error(`No ${FILE}: this site's base.css is still written by hand.`);
    process.exit(1);
  }
  let wfCss = null;
  try {
    wfCss = wireframeFromFiles(root);
  } catch (error) {
    console.error(`${WF_FILE}: ${error.message}`);
    process.exit(1);
  }
  const wfSheet = path.join(root, WF_SHEET);
  let wfNow = "";
  try {
    wfNow = readFileSync(wfSheet, "utf8");
  } catch {}
  const sheet = path.join(root, SHEET);
  let now = "";
  try {
    now = readFileSync(sheet, "utf8");
  } catch {}
  if (process.argv.includes("--check")) {
    if (wfCss !== null && wfNow !== wfCss) {
      console.error(`${WF_SHEET} is not what ${WF_FILE} gives. A change of the wireframes' system goes in ${WF_FILE}, then npm run system.`);
      process.exit(1);
    }
    if (now === css) {
      console.log(`${SHEET} is what ${FILE} gives.${wfCss !== null ? ` ${WF_SHEET} is what ${WF_FILE} gives.` : ""}`);
      return;
    }
    const [a, b] = [now.split("\n"), css.split("\n")];
    const at = a.findIndex((line, i) => line !== b[i]);
    console.error(
      `${SHEET} is not what ${FILE} gives (from line ${at + 1}):\n  - ${a[at] ?? ""}\n  + ${b[at] ?? ""}\nA change of the system goes in ${FILE}, then npm run system.`,
    );
    process.exit(1);
  }
  if (wfCss !== null) {
    writeFileSync(wfSheet, wfCss);
    console.log(`${WF_SHEET} written from ${WF_FILE}: ${wfCss.split("\n").length - 1} lines${wfNow === wfCss ? " (no change)" : ""}.`);
  }
  writeFileSync(sheet, css);
  console.log(
    `${SHEET} written from ${FILE}: ${css.split("\n").length - 1} lines${now === css ? " (no change)" : ""}.`,
  );
};
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main();
