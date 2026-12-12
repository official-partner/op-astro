/* OP System's frame (docs/sanity.md, OP's Edit): OP's proxy asks for a page with `x-op-frame`, signed by OP System
   (Ed25519, its private key a secret of OP's Worker): « v1.<expiry in s>.<signature> » over « op-frame|v1|<host>|<expiry> ».
   This site checks it with OP's public key, written below: no secret of its own. A signature is good for this site's
   own address only and for a few minutes, so one given to another site, or seen once, opens nothing here.
   A good one: the page is rendered from the drafts OP's Edit wrote. Any other value: what is published (still marked by
   field, so Edit knows each text's field; published words are public anyway). */

/** OP System's public key (Ed25519, the JWK's `x`): the same in every site made from OP's starter. */
export const OP_FRAME_PUBLIC = "9tMcveQLtxOR5RhhUW81ddQfS3_fgM06BfW4zcbgPGM";

const SKEW = 300; // seconds a signature lives, and the clocks' leeway
let key: Promise<CryptoKey | null> | undefined;

const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

function publicKey(): Promise<CryptoKey | null> {
  if (!OP_FRAME_PUBLIC) return Promise.resolve(null);
  return (key ??= crypto.subtle
    .importKey("jwk", { kty: "OKP", crv: "Ed25519", x: OP_FRAME_PUBLIC }, { name: "Ed25519" }, false, ["verify"])
    .catch(() => null));
}

/** Why a header is or is not OP System's signature for `host`, still alive: « signed », else « none » (not a
 *  signature), « old » (expired or too far ahead), « nokey » (no public key here, or the runtime refused it), « bad »
 *  (not OP's, or for another site). Said on the response (X-OP-Frame) for the team; never anything secret. */
export async function frameCheck(header: string | null, host: string): Promise<"signed" | "none" | "old" | "nokey" | "bad"> {
  const m = /^v1\.(\d{9,11})\.([A-Za-z0-9_-]{40,128})$/.exec(header || "");
  if (!m) return "none";
  const expiry = Number(m[1]), now = Math.floor(Date.now() / 1000);
  if (expiry < now - SKEW || expiry > now + 2 * SKEW) return "old";
  const k = await publicKey();
  if (!k) return "nokey";
  try {
    const ok = await crypto.subtle.verify({ name: "Ed25519" }, k, fromB64url(m[2]), new TextEncoder().encode(`op-frame|v1|${host.toLowerCase()}|${expiry}`));
    return ok ? "signed" : "bad";
  } catch {
    return "bad";
  }
}

/** True when `header` is OP System's signature for `host`, still alive. */
export async function signedByOp(header: string | null, host: string): Promise<boolean> {
  return (await frameCheck(header, host)) === "signed";
}
