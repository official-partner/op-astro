/* The Studio's schema, made from the site's one description of what the client edits (src/cms/model.mjs). A field is
   added or changed there, never here: the seed and the site's build read the same file (docs/sanity.md). */
import { defineArrayMember, defineField, defineType } from "sanity";
import type { FieldDefinition } from "sanity";
import { COLLECTIONS, LANGUAGES, LISTS, PAGES } from "../../src/cms/model.mjs";
import { memberType } from "../../src/cms/transform.mjs";
import { RICH_MARKS } from "../../src/cms/marks.mjs";
import { LinkInput } from "../LinkInput";

type ModelField = {
  name: string;
  kind: string;
  title: string;
  description?: string;
  options?: string[];
  of?: ModelField[];
  count?: number;
  marks?: string[];
};

/* a text in each language, side by side: the site's own first */
const locale = (name: string, kind: "string" | "text", title: string) =>
  defineType({
    name,
    title,
    type: "object",
    options: { columns: kind === "string" ? 2 : 1 },
    fields: LANGUAGES.map((lang) =>
      defineField({ name: lang.id, title: lang.title, type: kind, ...(kind === "text" ? { rows: 4 } : {}) }),
    ),
  });

/* a rich text's blocks (docs/sanity.md, Rich text): paragraphs, and what its field's marks allow (a link, bold and
   italic when they say nothing; lists when they name « ul » or « ol »). A link is picked from the site's pages or typed
   (LinkInput.tsx), never written as HTML. */
const ADDRESS = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i;
const blocksOf = (marks?: string[]) => {
  const own = marks && marks.length ? marks : RICH_MARKS;
  return defineArrayMember({
    type: "block",
    styles: [{ title: "Paragraph", value: "normal" }],
    lists: [
      ...(own.includes("ul") ? [{ title: "Bullets", value: "bullet" }] : []),
      ...(own.includes("ol") ? [{ title: "Numbers", value: "number" }] : []),
    ],
    marks: {
      decorators: [
        ...(own.includes("strong") ? [{ title: "Bold", value: "strong" }] : []),
        ...(own.includes("em") ? [{ title: "Italic", value: "em" }] : []),
      ],
      annotations: own.includes("a")
        ? [
            {
              name: "link",
              type: "object",
              title: "Link",
              fields: [
                defineField({
                  name: "href",
                  title: "Goes to",
                  type: "string",
                  components: { input: LinkInput },
                  validation: (rule) =>
                    rule.required().custom((v) => (!v || ADDRESS.test(v) ? true : "A page of the site (/…), a web address (https://…), an email (mailto:…) or a phone (tel:…)")),
                }),
              ],
            },
          ]
        : [],
    },
  });
};

function field(fl: ModelField, owner: string): FieldDefinition {
  const base = { name: fl.name, title: fl.title, description: fl.description };
  switch (fl.kind) {
    case "str":
      return defineField({ ...base, type: "string" });
    case "txt":
      return defineField({ ...base, type: "text", rows: 3 });
    case "lstr":
      return defineField({ ...base, type: "localeString" });
    case "ltxt":
      return defineField({ ...base, type: "localeText" });
    case "lpars":
      return defineField({
        ...base,
        type: "array",
        of: [defineArrayMember({ type: "localeText" })],
        // a fixed number of lines where the layout is drawn for it (the opening's phrases)
        ...(fl.count ? { validation: (rule: { length: (n: number) => unknown }) => rule.length(fl.count as number) } : {}),
      } as FieldDefinition);
    case "rich":
      return defineField({ ...base, type: "array", of: [blocksOf(fl.marks)] } as FieldDefinition);
    case "lrich":
      return defineField({
        ...base,
        type: "object",
        fields: LANGUAGES.map((lang) => defineField({ name: lang.id, title: lang.title, type: "array", of: [blocksOf(fl.marks)] } as FieldDefinition)),
      });
    case "img":
      // the crop is the client's: a picture keeps its frame centred on the site, so a new focus is a new crop
      return defineField({ ...base, type: "image", options: { hotspot: false } });
    case "enum":
      return defineField({ ...base, type: "string", options: { list: fl.options, layout: "radio", direction: "horizontal" } });
    case "tags":
      return defineField({ ...base, type: "array", of: [defineArrayMember({ type: "string" })], options: { list: fl.options } });
    case "num":
      return defineField({ ...base, type: "number" });
    case "bool":
      return defineField({ ...base, type: "boolean", initialValue: true });
    case "objs": {
      const t = memberType(owner, fl.name);
      return defineField({
        ...base,
        type: "array",
        of: [defineArrayMember({ name: t, type: "object", fields: (fl.of ?? []).map((sub) => field(sub, t)), preview: previewOf(fl.of ?? []) })],
      });
    }
    default:
      throw new Error(`src/cms/model.mjs: ${owner}.${fl.name}: no kind « ${fl.kind} »`);
  }
}

/* a row's title in the Studio: its first words, in the site's own language */
function previewOf(fields: ModelField[]) {
  const words = fields.find((f) => ["lstr", "str"].includes(f.kind));
  const pic = fields.find((f) => f.kind === "img");
  const own = LANGUAGES[0].id;
  return {
    select: {
      title: words ? (words.kind === "lstr" ? `${words.name}.${own}` : words.name) : "_key",
      ...(pic ? { media: pic.name } : {}),
    },
  };
}

const pages = PAGES.map((pg) =>
  defineType({
    name: pg.type,
    title: pg.title,
    type: "document",
    fields: pg.fields.map((fl: ModelField) => field(fl, pg.type)),
    preview: { prepare: () => ({ title: pg.title }) },
  }),
);

const lists = LISTS.map((list) =>
  defineType({
    name: list.type,
    title: list.title,
    type: "document",
    fields: [
      defineField({
        name: "items",
        title: `${list.item}s`,
        type: "array",
        of: [
          defineArrayMember({
            name: memberType(list.type),
            title: list.item,
            type: "object",
            fields: list.fields.map((fl: ModelField) => field(fl, memberType(list.type))),
            preview: previewOf(list.fields),
          }),
        ],
      }),
    ],
    preview: { prepare: () => ({ title: list.title }) },
  }),
);

const collections = COLLECTIONS.map((col) =>
  defineType({
    name: col.type,
    title: col.title,
    type: "document",
    fields: [
      ...col.fields.slice(0, 1).map((fl: ModelField) => field(fl, col.type)),
      defineField({
        name: "slug",
        title: "Address",
        type: "slug",
        description: `The page's address: ${col.route || `/${col.collection}`}/<this>. Changing it changes the page's address.`,
        options: { source: col.fields[0].name },
        validation: (rule) => rule.required(),
      }),
      ...col.fields.slice(1).map((fl: ModelField) => field(fl, col.type)),
    ],
    orderings: [{ title: "Order", name: "order", by: [{ field: "order", direction: "asc" }] }],
    preview: { select: { title: col.fields[0].name, media: col.fields.find((f: ModelField) => f.kind === "img")?.name } },
  }),
);

export const schemaTypes = [
  locale("localeString", "string", "Text"),
  locale("localeText", "text", "Text"),
  ...pages,
  ...lists,
  ...collections,
];

/** The pages and the lists are one document each (singletons): their ids are their types. */
export const PAGE_SINGLETONS = PAGES.map((p) => ({ type: p.type, title: p.title }));
export const LIST_SINGLETONS = LISTS.map((l) => ({ type: l.type, title: l.title }));
export const SINGLETONS = [...PAGE_SINGLETONS, ...LIST_SINGLETONS];
