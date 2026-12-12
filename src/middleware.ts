import { defineMiddleware } from "astro:middleware";
import { STUDIO_ORIGINS, previewOf, withPreview } from "@/utils/sanity-preview";

/* On the staging (an OP_LIVE build: review, rendered per request), for a page the Worker renders:
   - it gets the headers dist/_headers gives the static files (never indexed, the secure headers: integrations/op-live.mjs),
     and is never kept by a cache between the Worker and the person (OP's proxy included);
   - Sanity's Studio asks with its draft-mode cookie (src/utils/sanity-preview.ts): the page is rendered whole from the
     drafts, and only the Studio may frame it (frame-ancestors; X-Frame-Options left out, which would refuse it).
   Anywhere else this does nothing. */
declare const __OP_LIVE__: boolean;
declare const __OP_HEADERS__: [string, string][];

export const onRequest = defineMiddleware(async (context, next) => {
  if (!__OP_LIVE__ || context.isPrerendered) return next();
  const preview = await previewOf(context.request);
  // rendered to its end inside the scope (a streamed page would read its content after next() returned)
  const whole = async () => {
    const r = await next();
    return new Response(await r.arrayBuffer(), r);
  };
  let response = preview ? await withPreview(preview, whole) : await next();
  // the Studio's frame: a draft, and the endpoint that turns the draft mode on or off (src/sanity/draft-mode.ts)
  const framed = Boolean(preview) || context.url.pathname.startsWith("/api/draft-mode/");
  const write = () => {
    for (const [name, value] of __OP_HEADERS__) {
      if (framed && name === "X-Frame-Options") continue;
      if (!response.headers.has(name)) response.headers.set(name, value);
    }
    if (framed) response.headers.set("Content-Security-Policy", `frame-ancestors 'self' ${STUDIO_ORIGINS.join(" ")}`);
    response.headers.set("Cache-Control", "private, no-store");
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
