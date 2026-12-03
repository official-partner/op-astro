
/* The site's collections, edited in OP System's « Contenu » (which also writes this file when the team adds a
   collection or a field): one file per item in src/content/<collection>/, named by its slug. Names are code
   (English camelCase); each .describe() is the label people see, in the client's language. Every field is optional
   but the name; `visible` hides an item everywhere, `draft` keeps it on the staging only, `order` sorts them
   (src/utils/content.ts). Keep this form: one
   defineCollection per collection, a glob() loader, its z.object(); nothing else goes here (docs/content.md). A
   field is never a list of objects, but a page's sections and rows of small cells (below). */

/* A page built in sections (docs/content.md, Sections): the one list of objects a collection may hold. Each section
   is one of the kinds below, told by its `type`; each kind is a component of the site (src/components/content/
   Sections.astro). A kind is a z.object with its `type` as a z.literal, an `id` (a slug, its own in the item), `name`
   (for the team, never on the site) and `hidden`, then its own fields, of the kinds Contenu edits; its .describe() is
   the kind's name where people pick it. */

/* None in the starter (Dec 1, Sam: the samples were never used on a site): Contenu adds the first one here. */
export const collections = {};
