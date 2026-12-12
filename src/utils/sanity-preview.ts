import { AsyncLocalStorage } from "node:async_hooks";
import { stegaClean } from "@sanity/client/stega";
import { frameCheck } from "./op-frame.ts";

/* The live preview in the Studio (docs/sanity.md, The live preview): Sanity's Presentation tool shows the staging in a
   frame and turns its draft mode on through /api/draft-mode/enable (src/sanity/draft-mode.ts), which checks the
   Studio's one-time secret and sets a cookie. A page asked for with that cookie is rendered from the drafts, its words
   carrying Sanity's invisible marks (stega) so a click on a text opens its field in the Studio.

   The draft mode lives for one request only: src/middleware.ts renders the page inside withPreview(), and
   src/utils/cms.ts reads currentPreview(), never a module variable another request could see. Needs `nodejs_als` (wrangler.jsonc). Only on the staging (an OP_LIVE build): a static build
   has no request, so never a draft. */

/** The cookie the draft mode is kept in (Sanity's own name, @sanity/preview-url-secret/constants). */
export const PREVIEW_COOKIE = "sanity-preview-perspective";
/** Where the client's Studio is: the marks point there. */
export { STUDIO_URL } from "./sanity-config.ts";
import { STUDIO_URL } from "./sanity-config.ts";
/** Who may frame a draft: the Studio, Sanity's dashboard that shows the Studio in a frame of its own (www.sanity.io:
 *  every frame up to the window is checked), and the Studio run locally. */
export const STUDIO_ORIGINS = [STUDIO_URL, "https://www.sanity.io", "https://sanity.io", "http://localhost:3333"];

/** A request's draft mode; `error`: why its drafts could not be read (the page then shows what is published, and says
 *  why in the Studio's frame). `frame`: OP's frame (OP's proxy asks with `x-op-frame`): its words marked so OP's Edit
 *  knows which field of Sanity each text is (OpFrameMarks.astro); the drafts Edit wrote when the header is OP System's
 *  signature for this site (src/utils/op-frame.ts), else what is published. `signed`: whether it was. */
export type Preview = { perspective: string[] | "drafts" | "published"; error?: string; frame?: boolean; signed?: boolean; why?: string };
const store = new AsyncLocalStorage<Preview>();

/** The draft mode a request carries (its cookie, or OP's frame), or undefined. A perspective is « drafts », or a stack
 *  of release names the Studio picked (« summer,drafts »), checked to be names only. */
export async function previewOf(request: Request): Promise<Preview | undefined> {
  const cookie = request.headers.get("cookie") || "";
  const m = cookie.match(new RegExp(`(?:^|;\\s*)${PREVIEW_COOKIE}=([^;]*)`));
  if (!m) {
    const frame = request.headers.get("x-op-frame");
    if (!frame) return undefined;
    const why = await frameCheck(frame, new URL(request.url).host);
    const signed = why === "signed";
    return { perspective: signed ? "drafts" : "published", frame: true, signed, why };
  }
  const value = decodeURIComponent(m[1]);
  const names = value.split(",").filter(Boolean);
  if (!names.length || names.includes("raw") || !names.every((n) => /^[A-Za-z0-9_.-]{1,80}$/.test(n))) return { perspective: "drafts" };
  return { perspective: names.length === 1 && names[0] === "drafts" ? "drafts" : names };
}

/** Runs `fn` in the request's draft mode. */
export function withPreview<T>(preview: Preview, fn: () => T): T {
  return store.run(preview, fn);
}

/** The draft mode of the request being rendered, or undefined. */
export function currentPreview(): Preview | undefined {
  return store.getStore();
}

/** A value without Sanity's invisible marks: for what is not shown as text on the page (the <head>, an attribute the
 *  page's code compares). Nothing to do outside the draft mode. */
export function clean<T>(value: T): T {
  return currentPreview() ? strip(value) : value;
}

/* each string within plain objects and lists, the rest as it is (a picture's metadata, a URL keep their kind) */
function strip<T>(value: T): T {
  if (typeof value === "string") return stegaClean(value) as T;
  if (Array.isArray(value)) return value.map(strip) as T;
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, strip(v)])) as T;
  }
  return value;
}

/** The cookie that turns the draft mode on (or off: `null`). In Sanity's frame the page is another site's, so the
 *  cookie is cross-site: SameSite=None, Secure, and Partitioned (kept for that frame only). */
export function previewCookie(perspective: string | null): string {
  const value = perspective === null ? "" : encodeURIComponent(perspective);
  const age = perspective === null ? 0 : 3600;
  return `${PREVIEW_COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${age}`;
}
