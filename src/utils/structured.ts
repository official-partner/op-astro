/** Structured data (JSON-LD) for search engines and AI assistants (Dec 4, 2026; OP's skill op-seo, Structured data).
 *  BaseHead writes the site's own on the home (Organization, WebSite), from SITE_NAME, SITE_URL and
 *  src/data/organization.json (the social profiles, the email and the phone the site shows: the footer and the contact
 *  page read them there too, one place per fact). A page adds its own through the layout's `structuredData` prop, built
 *  with these helpers from the values the page shows, never a fact it does not show. Every address is on SITE_URL,
 *  never the staging's. */
import { SITE_LOCALE, SITE_NAME, SITE_URL } from "@/consts.ts";

type Thing = Record<string, unknown>;
type Organization = { name?: string; logo?: string; sameAs?: string[]; email?: string; telephone?: string };

const own = import.meta.glob<{ default: Organization }>("/src/data/organization.json", { eager: true });
const organization: Organization = Object.values(own)[0]?.default ?? {};

/** An address on the site's domain. */
export const absolute = (pathOrUrl: string) => new URL(pathOrUrl, SITE_URL).href;

const ORG = absolute("/#organization");

/** The site's own: the business and the site, on the home. */
export function siteData(): Thing[] {
  const filled = (o: Thing) => Object.fromEntries(Object.entries(o).filter(([, v]) => (Array.isArray(v) ? v.length : v)));
  return [
    filled({
      "@type": "Organization",
      "@id": ORG,
      name: organization.name || SITE_NAME,
      url: absolute("/"),
      logo: absolute(organization.logo || "/apple-touch-icon.png"),
      sameAs: (organization.sameAs ?? []).filter((u) => /^https:\/\//.test(u)),
      email: organization.email,
      telephone: organization.telephone,
    }),
    { "@type": "WebSite", "@id": absolute("/#website"), url: absolute("/"), name: SITE_NAME, inLanguage: SITE_LOCALE, publisher: { "@id": ORG } },
  ];
}

/** The trail to a page: Home, the section, the page. Show it on the page when the design has room for it. */
export const breadcrumb = (trail: { name: string; path: string }[]): Thing => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: absolute(t.path) })),
});

/** A listing page's items, in the page's order. */
export const itemList = (paths: string[]): Thing => ({
  "@type": "ItemList",
  itemListElement: paths.map((p, i) => ({ "@type": "ListItem", position: i + 1, url: absolute(p) })),
});

/** The questions and answers the page shows, from the same items. */
export const faqPage = (items: { question: string; answer: string }[]): Thing => ({
  "@type": "FAQPage",
  mainEntity: items.map((q) => ({ "@type": "Question", name: q.question, acceptedAnswer: { "@type": "Answer", text: q.answer } })),
});

/** An article or a post, with its date and its author as written. */
export const article = (a: { headline: string; path: string; datePublished?: string; author?: string; image?: string }): Thing => ({
  "@type": "BlogPosting",
  headline: a.headline,
  url: absolute(a.path),
  ...(a.datePublished ? { datePublished: a.datePublished } : {}),
  ...(a.author ? { author: { "@type": "Person", name: a.author } } : {}),
  ...(a.image ? { image: absolute(a.image) } : {}),
  publisher: { "@id": ORG },
});

/** A film or a video: only with its date (Google requires one, never invented), else nothing. */
export const video = (v: { name: string; description: string; thumbnail: string; uploadDate?: string; contentUrl?: string }): Thing | null =>
  v.uploadDate
    ? {
        "@type": "VideoObject",
        name: v.name,
        description: v.description,
        thumbnailUrl: absolute(v.thumbnail),
        uploadDate: v.uploadDate,
        ...(v.contentUrl ? { contentUrl: absolute(v.contentUrl) } : {}),
      }
    : null;

/** The page's graph, as BaseHead writes it: `<` escaped so a text never closes the script. */
export const graph = (things: (Thing | null | undefined)[]) =>
  JSON.stringify({ "@context": "https://schema.org", "@graph": things.filter(Boolean) }).replace(/</g, "\\u003c");
