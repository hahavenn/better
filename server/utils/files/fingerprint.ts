import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { Readable } from "node:stream";

import { FILE_FINGERPRINT_BLOCK_BYTES } from "~~/shared/constants/files.js";

import fingerprint from "~~/shared/helpers/files/fingerprint.js";

/**
 * Compute the browser-compatible full-content fingerprint with bounded memory.
 *
 * @description
 * Adapt the owned disk stream to the shared algorithm with native SHA-256.
 * Queue sizes are measured in bytes to preserve backpressure across adapters.
 *
 * @param path - Validated local original path
 *
 * @return Chained SHA-256 fingerprint
 */
export default async function (path: string): Promise<string> {
  const stream = createReadStream(path, {
    highWaterMark: FILE_FINGERPRINT_BLOCK_BYTES,
  });
  try {
    return await fingerprint(
      Readable.toWeb(stream, {
        strategy: {
          highWaterMark: FILE_FINGERPRINT_BLOCK_BYTES,
          size: (chunk: Uint8Array) => chunk.byteLength,
        },
      }),
      (bytes) => createHash("sha256").update(bytes).digest(),
    );
  } finally {
    stream.destroy();
  }
}
