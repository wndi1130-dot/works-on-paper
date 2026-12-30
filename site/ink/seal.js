// The seal: an Ed25519 signature. The browser's own code is used when it has it, and a small
// audited library when it does not. Both give the same bytes.
import * as fallback from "./vendor/ed25519.js";

/** @typedef {Uint8Array<ArrayBuffer>} Bytes */

const ED25519 = { name: "Ed25519" };
// The fixed start of an Ed25519 private key file (RFC 8410). WebCrypto takes a seed only in this wrapping.
const PKCS8 = [0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20];

/** @type {Promise<boolean> | null} */
let known = null;
/** Does this browser have Ed25519? Asked once. */
const native = () => (known ??= crypto.subtle.importKey("pkcs8", Uint8Array.from([...PKCS8, ...new Uint8Array(32).fill(1)]), ED25519, false, ["sign"]).then(() => true, () => false));

/** Ask ahead of time. */
export async function warmSeal() {
  await native();
}

/** A new key pair. Keep the seed secret: whoever has it can sign as you. */
export async function makeKey() {
  const seed = crypto.getRandomValues(new Uint8Array(32));
  return { publicKey: await fallback.getPublicKeyAsync(seed), seed };
}

/** @param {Uint8Array} seed 32 bytes from makeKey */
export async function sealer(seed) {
  if (seed.length !== 32) throw new RangeError("A seed is 32 bytes.");
  const secret = Uint8Array.from(seed);
  const publicKey = await fallback.getPublicKeyAsync(secret);
  if (!(await native())) return { publicKey, sign: (/** @type {Uint8Array} */ bytes) => fallback.signAsync(bytes, secret) };
  const key = await crypto.subtle.importKey("pkcs8", Uint8Array.from([...PKCS8, ...secret]), ED25519, false, ["sign"]);
  return { publicKey, sign: async (/** @type {Uint8Array} */ bytes) => new Uint8Array(await crypto.subtle.sign(ED25519, key, Uint8Array.from(bytes))) };
}

/**
 * True only for a good signature. Anything malformed is false, never an exception.
 * @param {Uint8Array} publicKey @param {Uint8Array} signature @param {Uint8Array} bytes
 */
export async function verify(publicKey, signature, bytes) {
  if (publicKey.length !== 32 || signature.length !== 64) return false;
  try {
    // zip215 false asks for the strict rules of RFC 8032, the ones browsers follow.
    if (!(await native())) return await fallback.verifyAsync(signature, bytes, publicKey, { zip215: false });
    const key = await crypto.subtle.importKey("raw", Uint8Array.from(publicKey), ED25519, false, ["verify"]);
    return await crypto.subtle.verify(ED25519, key, Uint8Array.from(signature), Uint8Array.from(bytes));
  } catch {
    return false;
  }
}

/** A short name for a key that two people can compare: 8 hex characters. @param {Uint8Array} publicKey */
export async function keyId(publicKey) {
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", Uint8Array.from(publicKey)));
  return hex(hash.subarray(0, 4));
}

/** @param {Uint8Array} bytes */
export const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
