/* What the client edits in Sanity, written once (docs/sanity.md): the content in Sanity, the structure in the code.
   Three readers use this one file:
   - studio/ turns it into Sanity's schema (studio/schemaTypes/index.ts): what the client sees in the Studio, its left
     column (studio/structure.ts) and where each document shows in its preview (studio/presentation.ts);
   - scripts/sanity-seed.mjs turns the site's files (src/data/, src/content/) into Sanity documents, to import once;
   - src/utils/cms.ts turns Sanity's documents back into the files' own shape, so the pages read the same data either
     way (src/data/<name>.json when no Sanity project is set, Sanity when one is).
   The starter has nothing in it: a site adds a page, a list or a collection here as its pages are built (docs/sanity.md,
   A page's words in Sanity), and deploys the Studio's schema again.

   A field's kind says how a file's value and Sanity's value match:
     str    a plain string, one language            json `href`          sanity `href`
     txt    a longer plain text, one language       json `note`          sanity `note` (text)
     lstr   a string in every language              json `name`+`nameFr` sanity `name: { fr, en }` (localeString)
     ltxt   a text in every language                json `text`+`textFr` sanity `text: { fr, en }` (localeText)
     lpars  paragraphs in every language            json `paragraphs`+`paragraphsEn` (lists of the same length)
                                                    sanity `paragraphs: [{ fr, en }]`
     rich   a rich text, one language: one field  json `body` (HTML: <p>, <br>, <a href>, <strong>, <em>)
            for all its paragraphs              sanity `body` (Portable Text: blocks, a link an annotation)
     lrich  a rich text in every language       json `body`+`bodyEn` sanity `body: { fr: [blocks], en: [blocks] }`
     img    a picture                               json a path under src/assets/ (lists) or from the item's file
                                                    (a collection) ; sanity an image (asset, crop)
     enum   one word of a fixed set                 json `theme`         sanity `theme` (a list of options)
     tags   several words of a fixed set            json `studios: []`   sanity `studios: []`
     num    a number                                json `lat`           sanity `lat`
     bool   yes or no                               json `visible`       sanity `visible`
     objs   a list of objects, each with an `id`    json `left: [{ id, … }]` sanity `left: [{ _key: id, … }]`
   A list's items are a Sanity array: the item's `id` is its `_key`, so a copy made in the Studio gets an id of its own
   and the build never sees two items with the same one.
   A text field's `marks`: what its words may hold besides themselves, as HTML (« a », « strong », « em »), none when it
   is not said. OP's Edit offers that and nothing more (FIELD_MARKS, below; src/components/system/OpFrameMarks.astro).
   A text of more than one paragraph is one rich text (`rich`, `lrich`: Sam, Dec 13, « prioriser un bloc texte seul
   rich texte »), never a list of paragraph fields: the client writes it as in a document, Enter a new paragraph, a link
   picked from the site's pages (LINKS, below) or typed. Its `marks` say what else it holds: a link, bold and italic
   when they say nothing, « ul » or « ol » for lists. The page shows it in Lumos's RichText (docs/sanity.md, Rich text),
   where the site's CSS styles its paragraphs (`.rich-text p + p`, `:nth-child`, a class of the page's own).
   A field's other options, for the Studio (Sam, Dec 13: « optimiser les fields »): `description` (a line under its
   name), `max` (a warning past that many characters: a title for Google 60, its description 160, a button), `readOnly`
   (shown, set by the team: a map's coordinates), `hidden`. The Studio names a list's row by its words, with its next
   text under them, and puts a page's fields in three tabs: Words, Pictures, For Google (`seo…`).
   Where a document shows, for the Studio's preview: a page's `path` (« / »), a list's `pages` (« ["/", "/about"] »), a
   collection's `route` (« /team »: its items at /team/<slug>).

   The team keeps in the code what is not the client's: the system, the components and their order on a page, the
   motion, the forms, the site's shared words (src/data/words.json: read without waiting by src/utils/i18n.ts). */

import { richMarks } from "./marks.mjs";

/** The site's languages, as src/consts.ts's SITE_LOCALES: the first is the site's own (the files' plain key), the
 *  others take the key's suffix (`nameEn`). */
export const LANGUAGES = [{ id: "fr", title: "Français", suffix: "" }];

// a field: f("name", "lstr", "Name"), f("photo", "img", "Portrait"), f("items", "objs", "Rows", { of: [ … ] })
// eslint-disable-next-line no-unused-vars
const f = (name, kind, title, extra = {}) => ({ name, kind, title, ...extra });

/** The lists: one Sanity document each, its items in order (`items`), from src/data/<file>.json.
 *  { type: "care", file: "care", title: "Home · Care rows", item: "Care row", pages: ["/"], fields: [ … ] } */
export const LISTS = [];

/** The collections: one Sanity document per item, from src/content/<collection>/ (src/content.config.ts).
 *  { type: "member", collection: "team", title: "Team", route: "/team", fields: [ … ] } */
export const COLLECTIONS = [];

/** The pages: one Sanity document each, their words and pictures (src/data/page-<name>.json). Which sections a page
 *  has, and in what order, is the team's: in its .astro file.
 *  { type: "pageHome", file: "page-home", title: "Home", path: "/", fields: [ … ] } */
export const PAGES = [];

/** The places a link in a rich text may go to, offered in the Studio's list (studio/LinkInput.tsx); any other address
 *  can be typed. A site adds its own: { title: "Studios", href: "/#locations" }. */
export const LINKS = [{ title: "Home", href: "/" }];

/** Fields whose values are never words on the page (an id, a link, a choice the page's code compares): never given
 *  Sanity's invisible marks in a preview (src/utils/cms.ts), so the page's code reads them as they are. */
export const UNMARKED = ["group", "phone", "address", "lat", "lng", "seoTitle", "seoDescription", "number", "order", "visible", "href", "theme", "style", "listItem", "marks"];

/** Every Sanity type this file makes, by name. */
export const TYPES = [...PAGES.map((p) => p.type), ...LISTS.map((l) => l.type), ...COLLECTIONS.map((c) => c.type)];
/** The fields whose words may hold HTML, for OP's Edit: { "<type>:<path>": ["a"] }, a path with its lists' items as
 *  `[]` and without its language (« firstTimersGuide:items[].entries[].paragraphs[] »). A field not here holds words only. */
export const FIELD_MARKS = (() => {
  const out = {};
  const walk = (type, fields, prefix) => {
    for (const field of fields) {
      const path = prefix + field.name + (field.kind === "objs" || field.kind === "lpars" || field.kind === "tags" ? "[]" : "");
      if (field.kind === "objs" && field.of) walk(type, field.of, `${path}.`);
      if (field.kind === "rich" || field.kind === "lrich") out[`${type}:${path}`] = richMarks(field.marks).filter((m) => m !== "br" && m !== "li");
      // the list of paragraphs it replaces, while a document still holds it: each paragraph its link, bold and italic
      if (field.was) out[`${type}:${prefix}${field.was}[]`] = (field.marks && field.marks.length ? field.marks : ["a", "strong", "em"]).filter((m) => m !== "ul" && m !== "ol");
      else if (field.marks && field.marks.length) out[`${type}:${path}`] = field.marks;
    }
  };
  for (const list of LISTS) walk(list.type, list.fields, "items[].");
  for (const page of PAGES) walk(page.type, page.fields, "");
  for (const collection of COLLECTIONS) walk(collection.type, collection.fields, "");
  return out;
})();
