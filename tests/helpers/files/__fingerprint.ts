import { createHash } from "node:crypto";

import { FILE_FINGERPRINT_BLOCK_BYTES } from "~~/shared/constants/files.js";

/**
 * Calculate an independent reference identity for test fixture bytes.
 *
 * @param bytes - Complete small test original
 * @return Chained SHA-256 in protocol format
 */
export default function (bytes: Uint8Array) {
  let chain = Buffer.alloc(32);
  for (
    let offset = 0;
    offset < bytes.length;
    offset += FILE_FINGERPRINT_BLOCK_BYTES
  ) {
    const block = createHash("sha256")
      .update(bytes.subarray(offset, offset + FILE_FINGERPRINT_BLOCK_BYTES))
      .digest();
    chain = createHash("sha256").update(chain).update(block).digest();
  }
  return chain.toString("hex");
}
