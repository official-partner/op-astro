import { AsyncLocalStorage } from "node:async_hooks";
import { stegaClean } from "@sanity/client/stega";
import { getSecret } from "astro:env/server";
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
import { PROJECT_ID, STUDIO_URL } from "./sanity-config.ts";
/** Who may frame a draft: the Studio, Sanity's dashboard that shows the Studio in a frame of its own (www.sanity.io:
 *  every frame up to the window is checked), and the Studio run locally. */
export const STUDIO_ORIGINS = [STUDIO_URL, "https://www.sanity.io", "https://sanity.io", "http://localhost:3333"];

/** A request's draft mode; `error`: why its drafts could not be read (the page then shows what is published, and says
 *  why in the Studio's frame). `frame`: OP's frame (OP's proxy asks with `x-op-frame`): its words marked so OP's Edit
 *  knows which field of Sanity each text is (OpFrameMarks.astro); the drafts Edit wrote when the header is OP System's
 *  signature for this site (src/utils/op-frame.ts), else what is published. `signed`, `why`: whether it was, and why not. */
export type Preview = { perspective: string[] | "drafts" | "published"; error?: string; frame?: boolean; signed?: boolean; why?: string; took?: number };
const store = new AsyncLocalStorage<Preview>();

/* The cookie is signed (Dec 12, the review of the chain: it was the bare word « drafts », which anyone could type and
   then read every draft on the staging). Its value: « v1.<expiry>.<signature>.<perspective> », an HMAC of this site's
   host, the expiry and the perspective, with a key made from SANITY_TOKEN (the Worker's secret, which the draft mode
   needs anyway: no other secret to set). Only /api/draft-mode/enable makes one, once Sanity has checked the Studio's
   one-time secret. A cookie that is not this site's own, or too old, is no cookie. */
const COOKIE_LIFE = 3600;
async function cookieKey(): Promise<CryptoKey | null> {
  // read at the request, never when the module loads (the Worker's secrets are not there yet then)
  const token = getSecret("SANITY_TOKEN") || "";
  if (!token) return null;
  const raw = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`op preview cookie|v1|${token}`));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}
const signedText = (host: string, expiry: number, perspective: string) => new TextEncoder().encode(`preview|v1|${host.toLowerCase()}|${expiry}|${perspective}`);
const b64url = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (text: string) => Uint8Array.from(atob(text.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((text.length + 3) % 4)), (c) => c.charCodeAt(0));

/* what a cookie's value is worth: the perspective it holds, when the value is this site's own and still alive; else
   why not (« format »: not a cookie of this kind, the old bare word included; « old »; « nokey »: no SANITY_TOKEN
   here; « bad »: not signed by this site for this host) */
async function cookieRead(value: string, host: string): Promise<{ perspective: string } | { why: string }> {
  const m = /^v1\.(\d{9,11})\.([A-Za-z0-9_-]{20,100})\.([A-Za-z0-9_.,-]{1,400})$/.exec(value);
  if (!m) return { why: "format" };
  const expiry = Number(m[1]);
  if (expiry < Math.floor(Date.now() / 1000)) return { why: "old" };
  const key = await cookieKey();
  if (!key) return { why: "nokey" };
  try {
    return (await crypto.subtle.verify("HMAC", key, fromB64url(m[2]), signedText(host, expiry, m[3]))) ? { perspective: m[3] } : { why: "bad" };
  } catch {
    return { why: "bad" };
  }
}
const cookiePerspective = async (value: string, host: string): Promise<string | null> => {
  const read = await cookieRead(value, host);
  return "perspective" in read ? read.perspective : null;
};
const cookieValue = (request: Request): string => {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${PREVIEW_COOKIE}=([^;]*)`));
  try { return m ? decodeURIComponent(m[1]) : ""; } catch { return ""; }
};

/** Why a request's draft-mode cookie opens nothing: « none » (no cookie came), « format », « old », « nokey », « bad »;
 *  "" when it is good. For the page the Studio's frame is shown instead of a refusal it could not read
 *  (src/middleware.ts). */
export async function cookieRefusal(request: Request): Promise<string> {
  const value = cookieValue(request);
  if (!value) return "none";
  const read = await cookieRead(value, new URL(request.url).host);
  return "why" in read ? read.why : "";
}

/** The draft mode a request carries (its cookie, signed by this site, or OP's frame), or undefined. A perspective is
 *  « drafts », or a stack of release names the Studio picked (« summer,drafts »), checked to be names only. OP's frame
 *  shows the drafts when its header is OP System's signature for this site (src/utils/op-frame.ts). */
export async function previewOf(request: Request): Promise<Preview | undefined> {
  const host = new URL(request.url).host;
  const value = cookieValue(request);
  const perspective = value ? await cookiePerspective(value, host) : null;
  if (!perspective) {
    const frame = request.headers.get("x-op-frame");
    if (!frame) return undefined;
    const why = await frameCheck(frame, host, PROJECT_ID);
    const signed = why === "signed";
    return { perspective: signed ? "drafts" : "published", frame: true, signed, why };
  }
  const names = perspective.split(",").filter(Boolean);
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

/** The cookie that turns the draft mode on for `host` (or off: `null`), signed (above). In Sanity's frame the page is
 *  another site's, so the cookie is cross-site: SameSite=None, Secure, and Partitioned (kept for that frame only).
 *  Without SANITY_TOKEN no cookie can be made: the one that removes it. */
export async function previewCookie(perspective: string | null, host: string): Promise<string> {
  const off = `${PREVIEW_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`;
  if (perspective === null) return off;
  const key = await cookieKey();
  if (!key) return off;
  const expiry = Math.floor(Date.now() / 1000) + COOKIE_LIFE;
  const sig = b64url(await crypto.subtle.sign("HMAC", key, signedText(host, expiry, perspective)));
  return `${PREVIEW_COOKIE}=${encodeURIComponent(`v1.${expiry}.${sig}.${perspective}`)}; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=${COOKIE_LIFE}`;
}
