/* The site's Studio: where the client's words, pictures and lists are edited (docs/sanity.md). Its project, dataset and
   name come from the site's op.config.json (« sanity », written when OP System makes the site); the environment may
   override them (SANITY_STUDIO_PROJECT_ID, SANITY_STUDIO_DATASET). */
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { schemaTypes } from "./schemaTypes";
import { singletonTypes, structure } from "./structure";
import { presentation } from "./presentation";
import { DATASET, PROJECT_ID, TITLE, NAME } from "./site";

export default defineConfig({
  name: NAME,
  title: TITLE,
  projectId: PROJECT_ID,
  dataset: DATASET,
  // the site beside its fields, in its draft mode (presentation.ts)
  plugins: [structureTool({ structure }), presentation, visionTool()],
  schema: {
    types: schemaTypes,
    // a page or a list is one document: not in « Create » (a collection's items are)
    templates: (prev) => prev.filter((t) => !singletonTypes.has(t.schemaType)),
  },
  document: {
    // a page's or a list's document is never duplicated, deleted or unpublished: its fields and items are what changes
    actions: (prev, { schemaType }) =>
      singletonTypes.has(schemaType) ? prev.filter((a) => a.action && ["publish", "discardChanges", "restore"].includes(a.action)) : prev,
  },
});
