/** Page metadata for `BaseHead` and layouts. */
export interface SeoProps {
  /** Page title. The site name is appended. */
  title?: string;
  /** The whole title, kept word for word (the current site's, an item's `seoTitle`): the site name is not appended. */
  seoTitle?: string;
  /** Page and social description. Defaults to `SITE_DESCRIPTION`. */
  description?: string;
  /** Social image. Defaults to `/og-image.jpg`. */
  image?: string;
  /** Open Graph type. */
  type?: "website" | "article";
  /** Override `NOINDEX_ROUTES` for this page's robots tag. */
  noindex?: boolean;
  /** This page is a version of another (docs/versions.md): that page's address. Its canonical points there. */
  versionOf?: string;
  /** The same page in the site's other languages, by language (`{ en: "/en/about" }`), where its name differs and
   *  `src/data/translations.json` does not say it (a collection's item page). docs/languages.md. */
  translations?: Record<string, string>;
  /** The page's own structured data (src/utils/structured.ts: breadcrumb, itemList, faqPage, article, video), after the
   *  site's own on the home. */
  structuredData?: Record<string, unknown> | (Record<string, unknown> | null)[] | null;
}
