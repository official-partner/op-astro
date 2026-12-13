/* The Studio's left column: the pages, the collections, then the site's lists (a page and a list are one document each),
   all from the site's model (src/cms/model.mjs). */
import type { StructureResolver } from "sanity/structure";
import { COLLECTIONS } from "../src/cms/model.mjs";
import { LIST_SINGLETONS, PAGE_SINGLETONS, SINGLETONS } from "./schemaTypes";
import { TITLE } from "./site";

export const structure: StructureResolver = (S) => {
  const one = (s: { type: string; title: string }) =>
    S.listItem().title(s.title).id(s.type).child(S.document().schemaType(s.type).documentId(s.type).title(s.title));
  const groups = [
    PAGE_SINGLETONS.map(one),
    COLLECTIONS.map((c: { type: string; title: string }) =>
      S.listItem().title(c.title).child(S.documentTypeList(c.type).title(c.title).defaultOrdering([{ field: "order", direction: "asc" }])),
    ),
    LIST_SINGLETONS.map(one),
  ].filter((g) => g.length);
  return S.list()
    .title(TITLE)
    .items(groups.flatMap((g, i) => (i ? [S.divider(), ...g] : g)));
};

/** The types that are one document only: never offered in « Create », never duplicated or deleted. */
export const singletonTypes = new Set(SINGLETONS.map((s) => s.type));
