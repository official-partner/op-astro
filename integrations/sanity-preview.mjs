// The Studio's live preview (docs/sanity.md, The live preview): on the staging only (an OP_LIVE build, rendered per
// request), the routes Sanity's Presentation tool turns the draft mode on and off with, /api/draft-mode/<action>
// (src/sanity/draft-mode.ts). A static build (main) has no request and so no draft: no route, nothing changes there.
export default function sanityPreview({ live }) {
  return {
    name: "sanity-preview",
    hooks: {
      "astro:config:setup": ({ injectRoute }) => {
        if (!live) return;
        injectRoute({ pattern: "/api/draft-mode/[action]", entrypoint: "./src/sanity/draft-mode.ts", prerender: false });
      },
    },
  };
}
