import { defineMiddleware } from "astro:middleware";
import { STUDIO_ORIGINS, cookieRefusal, previewOf, withPreview } from "@/utils/sanity-preview";

/* On the staging (an OP_LIVE build: review, rendered per request), for a page the Worker renders:
   - it gets the headers dist/_headers gives the static files (never indexed, the secure headers: integrations/op-live.mjs),
     and is never kept by a cache between the Worker and the person (OP's proxy included);
   - Sanity's Studio asks with its draft-mode cookie (src/utils/sanity-preview.ts): the page is rendered whole from the
     drafts, and only the Studio may frame it (frame-ancestors; X-Frame-Options left out, which would refuse it);
   - a page the Studio's frame asks for without a good cookie (Dec 12: the frame then showed Chrome's refusal, a grey
     page nobody could read) is answered with a few words the Studio may frame: that the preview could not open, and
     why (no cookie came, or it is old, or not this site's). Nothing of the site's content, published or not.
   Anywhere else this does nothing. */
declare const __OP_LIVE__: boolean;
declare const __OP_HEADERS__: [string, string][];

/* asked by a frame (never a tab) of another site: the Studio's, or one the note refuses as the page would have (the
   public page may be framed by no other site, and the note by the Studio only). The browser says it is a frame of
   another site (Sec-Fetch-Dest, Sec-Fetch-Site); an older one names the Studio in its Referer */
function fromStudioFrame(request: Request): boolean {
  if (request.headers.get("sec-fetch-dest") !== "iframe") return false;
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  try {
    return STUDIO_ORIGINS.includes(new URL(request.headers.get("referer") || "").origin);
  } catch {
    return false;
  }
}

const WHY: Record<string, string> = {
  none: "no preview session reached the site",
  old: "the preview session is over an hour old",
  format: "the preview session is from an earlier version of the site",
  bad: "the preview session was not made by this site",
  nokey: "the site has no SANITY_TOKEN",
};

/* the few words the Studio's frame shows in place of a page it may not see */
function studioNote(why: string, host: string): Response {
  const reason = WHY[why] || WHY.none;
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Preview not open</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font:16px/1.5 system-ui,sans-serif;background:#f3f3f1;color:#1a1a1a}main{max-width:32rem;padding:2rem}h1{font-size:1.25rem;margin:0 0 .5rem}p{margin:0 0 .75rem}small{color:#666}</style></head><body><main><h1>The preview could not open</h1><p>Reload this page of the Studio to start the preview again.</p><small>Why: ${reason} (${why || "none"}, ${host.replace(/[^A-Za-z0-9.:-]/g, "")}).</small></main></body></html>`;
  return new Response(body, {
    status: 401,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `frame-ancestors 'self' ${STUDIO_ORIGINS.join(" ")}`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export const onRequest = defineMiddleware(async (context, next) => {
  if (!__OP_LIVE__ || context.isPrerendered) return next();
  const preview = await previewOf(context.request);
  if ((!preview || preview.frame) && !context.url.pathname.startsWith("/api/") && fromStudioFrame(context.request)) {
    return studioNote(await cookieRefusal(context.request), context.url.host);
  }
  // rendered to its end inside the scope (a streamed page would read its content after next() returned)
  const whole = async () => {
    const r = await next();
    return new Response(await r.arrayBuffer(), r);
  };
  const began = Date.now();
  let response = preview ? await withPreview(preview, whole) : await next();
  const rendered = Date.now() - began;
  // the Studio's frame: a draft, and the endpoint that turns the draft mode on or off (src/sanity/draft-mode.ts)
  const framed = Boolean(preview) || context.url.pathname.startsWith("/api/draft-mode/");
  const write = () => {
    for (const [name, value] of __OP_HEADERS__) {
      if (framed && name === "X-Frame-Options") continue;
      if (!response.headers.has(name)) response.headers.set(name, value);
    }
    if (framed) response.headers.set("Content-Security-Policy", `frame-ancestors 'self' ${STUDIO_ORIGINS.join(" ")}`);
    response.headers.set("Cache-Control", "private, no-store");
    // how long the page took here, and Sanity within it (the drafts' read): seen in the browser's Network panel and by
    // OP's proxy, so a page slow to come says where its time went (Sam, Dec 16)
    response.headers.set("Server-Timing", [`render;dur=${rendered}`, ...(preview?.took !== undefined ? [`sanity;dur=${preview.took}`] : [])].join(", "));
    // OP's frame: what it was given, said to whoever looks: « drafts » (OP System's signature, good), « published »
    // (none, or not good: src/utils/op-frame.ts), « … error » (the drafts could not be read: its reason in the logs)
    if (preview?.frame) response.headers.set("X-OP-Frame", `${preview.perspective}${preview.signed || !preview.why ? "" : ` (${preview.why})`}${preview.error ? " error" : ""}`);
  };
  try {
    write();
  } catch {
    // a response whose headers cannot change (a redirect): the same one, its headers writable
    response = new Response(response.body, response);
    write();
  }
  return response;
});
