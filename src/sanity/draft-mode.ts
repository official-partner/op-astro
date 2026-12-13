import type { APIRoute } from "astro";
import { SANITY_TOKEN } from "astro:env/server";
import { DATASET as SANITY_DATASET, PROJECT_ID as SANITY_PROJECT_ID } from "@/utils/sanity-config";
import { previewCookie, previewOf } from "../utils/sanity-preview.ts";

/* /api/draft-mode/<action>, on the staging only (integrations/sanity-preview.mjs adds the route to an OP_LIVE build):
   - enable: Sanity's Presentation tool opens it in its frame with a one-time secret it has just written in the dataset;
     the secret is checked against Sanity (with SANITY_TOKEN, a Viewer token: the Worker's secret), then the draft mode's
     cookie is set, signed by this site (src/utils/sanity-preview.ts: a cookie typed by hand opens nothing), and the
     frame goes to the page the Studio asked for. A wrong or old secret: 401, no cookie.
   - disable: the cookie removed, back to the home.
   - perspective: the Studio says which version it shows (drafts, or a release); the cookie follows, for a request that
     already carries a good one only. 204 when nothing
     changed, so the page does not reload for nothing (src/components/system/SanityPreview.astro).
   Never prerendered: a static build has no such route. */
export const prerender = false;

const API = "2025-02-19";

export const GET: APIRoute = async ({ params, request, url, redirect }) => {
  if (!SANITY_PROJECT_ID) return new Response("No Sanity project for this build", { status: 404 });

  if (params.action === "disable") {
    return new Response(null, { status: 307, headers: { Location: "/", "Set-Cookie": await previewCookie(null, url.host) } });
  }

  if (params.action === "perspective") {
    const asked = url.searchParams.get("perspective") || "";
    const now = await previewOf(request);
    if (!now || now.frame || !/^[A-Za-z0-9_.,-]{1,400}$/.test(asked)) return new Response(null, { status: 400 });
    const current = Array.isArray(now.perspective) ? now.perspective.join(",") : now.perspective;
    if (current === asked) return new Response(null, { status: 204 });
    return new Response(null, { status: 200, headers: { "Set-Cookie": await previewCookie(asked, url.host) } });
  }

  if (params.action === "enable") {
    if (!SANITY_TOKEN) return new Response("The live preview needs SANITY_TOKEN (docs/sanity.md, The live preview)", { status: 500 });
    const [{ createClient }, { validatePreviewUrl }] = await Promise.all([
      import("@sanity/client"),
      import("@sanity/preview-url-secret"),
    ]);
    const client = createClient({ projectId: SANITY_PROJECT_ID, dataset: SANITY_DATASET, apiVersion: API, useCdn: false, token: SANITY_TOKEN });
    let checked: Awaited<ReturnType<typeof validatePreviewUrl>>;
    try {
      checked = await validatePreviewUrl(client, request.url);
    } catch (err) {
      // said plainly (never the token): a token refused by Sanity, Sanity out of reach
      const why = err instanceof Error ? err.message : String(err);
      console.error(`[sanity] draft mode: ${why}`);
      return new Response(`The secret could not be checked with Sanity: ${why}`, { status: 502 });
    }
    const { isValid, redirectTo = "/", studioPreviewPerspective } = checked;
    if (!isValid) return new Response("Invalid secret", { status: 401 });
    // the page asked for, on this site only (a path, never another host)
    const to = new URL(redirectTo, url);
    const path = to.origin === url.origin ? `${to.pathname}${to.search}` : "/";
    const perspective = studioPreviewPerspective && /^[A-Za-z0-9_.,-]{1,400}$/.test(studioPreviewPerspective) ? studioPreviewPerspective : "drafts";
    return new Response(null, { status: 307, headers: { Location: path, "Set-Cookie": await previewCookie(perspective, url.host) } });
  }

  return redirect("/", 307);
};
