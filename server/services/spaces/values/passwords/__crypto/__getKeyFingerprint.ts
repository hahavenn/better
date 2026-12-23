import { createHash } from "node:crypto";

/**
 * Compute the verifier stored alongside a wrapped data key.
 *
 * @param key - Random vault data key
 * @return SHA-256 digest bytes
 */
export default function (key: Buffer) {
  return createHash("sha256").update(key).digest();
}
