/* The live preview (docs/sanity.md, The live preview): Sanity's Presentation tool shows the site's staging in a frame,
   in its draft mode, and says on which pages each document shows, all from the site's model (src/cms/model.mjs: a
   page's `path`, a list's `pages`, a collection's `route`). The staging's address: site.ts's PREVIEW_URL. */
import { defineDocuments, defineLocations, presentationTool, type DocumentLocation } from "sanity/presentation";
import { COLLECTIONS, LANGUAGES, LISTS, PAGES } from "../src/cms/model.mjs";
import { PREVIEW_URL } from "./site";

type Page = { type: string; title: string; path?: string };
type List = { type: string; title: string; pages?: string[] };
type Collection = { type: string; title: string; collection: string; route?: string; fields: { name: string }[] };

/* a path in every language of the site: the site's own at the root, each other under /<code> */
const inEvery = (href: string) =>
  LANGUAGES.map((lang: { id: string }, i: number) => ({ code: lang.id, href: i ? `/${lang.id}${href === "/" ? "" : href}` : href }));
const titled = (title: string, href: string): DocumentLocation[] =>
  inEvery(href).map((l, i) => ({ title: i ? `${title} (${l.code.toUpperCase()})` : title, href: l.href }));
const pageTitle = (href: string) => (PAGES as Page[]).find((p) => (p.path || "/") === href)?.title || href;

export const presentation = presentationTool({
  previewUrl: {
    initial: PREVIEW_URL,
    previewMode: { enable: "/api/draft-mode/enable", disable: "/api/draft-mode/disable" },
  },
  allowOrigins: [new URL(PREVIEW_URL).origin, "http://localhost:4321"],
  resolve: {
    // the page open in the frame opens its document beside it
    mainDocuments: defineDocuments([
      ...(PAGES as Page[]).filter((p) => p.path).flatMap((p) => inEvery(p.path as string).map((l) => ({ route: l.href, filter: `_id == "${p.type}"` }))),
      ...(COLLECTIONS as Collection[]).flatMap((c) =>
        inEvery(`${c.route || `/${c.collection}`}/:slug`).map((l) => ({ route: l.href, filter: `_type == "${c.type}" && slug.current == $slug` })),
      ),
    ]),
    locations: {
      ...Object.fromEntries(
        (PAGES as Page[]).filter((p) => p.path).map((p) => [p.type, defineLocations({ locations: titled(p.title, p.path as string) })]),
      ),
      ...Object.fromEntries(
        (LISTS as List[]).filter((l) => l.pages?.length).map((l) => [
          l.type,
          defineLocations({ locations: (l.pages as string[]).flatMap((href) => titled(pageTitle(href), href)) }),
        ]),
      ),
      ...Object.fromEntries(
        (COLLECTIONS as Collection[]).map((c) => [
          c.type,
          defineLocations({
            select: { title: c.fields[0]?.name || "_id", slug: "slug.current" },
            resolve: (doc) => (doc?.slug ? { locations: titled(doc.title || c.title, `${c.route || `/${c.collection}`}/${doc.slug}`) } : null),
          }),
        ]),
      ),
    },
  },
});
