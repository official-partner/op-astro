/* OP System's frame (docs/sanity.md, OP's Edit): OP's proxy asks for a page with `x-op-frame`, signed by OP System
   (Ed25519, its private key a secret of OP's Worker): « v2.<expiry in s>.<Sanity project>.<signature> » over
   « op-frame|v2|<host>|<Sanity project>|<expiry> ». This site checks it with OP's public key, written below (no secret
   of its own), and that the Sanity project named is its own. OP System signs only for someone who may change the
   content of an OP project that keeps a key Sanity accepts for that Sanity project: someone who could read its drafts
   from Sanity anyway. A signature is good for this site's own address and Sanity project only, and for a few minutes.
   The first version (« v1 », Dec 12 morning) named the host alone: any OP project pointed at this site's address was
   given it. It is refused.
   A good one: the page is rendered from the drafts OP's Edit wrote. Any other value: what is published (still marked by
   field, so Edit knows each text's field; published words are public anyway). */

/** OP System's public key (Ed25519, the JWK's `x`): the same in every site made from OP's starter. */
export const OP_FRAME_PUBLIC = "90itSPgL9fzQfr6fZBQuN8d1yJh0COlt6glpOXak3TA";

const SKEW = 300; // seconds a signature lives, and the clocks' leeway
let key: Promise<CryptoKey | null> | undefined;

const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));

function publicKey(): Promise<CryptoKey | null> {
  if (!OP_FRAME_PUBLIC) return Promise.resolve(null);
  return (key ??= crypto.subtle
    .importKey("jwk", { kty: "OKP", crv: "Ed25519", x: OP_FRAME_PUBLIC }, { name: "Ed25519" }, false, ["verify"])
    .catch(() => null));
}

/** Why a header is or is not OP System's signature for `host` and this site's Sanity `project`, still alive:
 *  « signed », else « none » (not a signature, the first version's included), « old » (expired or too far ahead),
 *  « nokey » (no public key here, or the runtime refused it, or this site has no Sanity project), « bad » (not OP's,
 *  or for another site), « other » (OP's, for another Sanity project). Said on the response (X-OP-Frame) for the
 *  team; never anything secret. */
export async function frameCheck(header: string | null, host: string, project: string): Promise<"signed" | "none" | "old" | "nokey" | "bad" | "other"> {
  const m = /^v2\.(\d{9,11})\.([a-z0-9]{1,32})\.([A-Za-z0-9_-]{40,128})$/.exec(header || "");
  if (!m) return "none";
  const expiry = Number(m[1]), now = Math.floor(Date.now() / 1000);
  if (expiry < now - SKEW || expiry > now + 2 * SKEW) return "old";
  const k = await publicKey();
  if (!k || !project) return "nokey";
  try {
    const ok = await crypto.subtle.verify({ name: "Ed25519" }, k, fromB64url(m[3]), new TextEncoder().encode(`op-frame|v2|${host.toLowerCase()}|${m[2]}|${expiry}`));
    if (!ok) return "bad";
    return m[2] === project ? "signed" : "other";
  } catch {
    return "bad";
  }
}

/** True when `header` is OP System's signature for `host` and `project`, still alive. */
export async function signedByOp(header: string | null, host: string, project: string): Promise<boolean> {
  return (await frameCheck(header, host, project)) === "signed";
}
