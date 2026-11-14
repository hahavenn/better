import type { FileFingerprintDigest } from "~~/shared/types/files.js";

import { FILE_FINGERPRINT_BLOCK_BYTES } from "~~/shared/constants/files.js";

/**
 * Fingerprint a byte stream using the shared chained SHA-256 contract.
 *
 * @description
 * Reassemble source chunks into fixed-size blocks, starting from 32 zero bytes.
 * Each block updates the chain with SHA256(chain || SHA256(block)). Process a
 * final partial block once; an empty source retains the initial zero chain.
 * Sequential writes keep memory bounded and propagate cancellation and errors
 * to the source stream.
 *
 * @param source - Byte stream with arbitrary chunk boundaries
 * @param digest - Environment-provided SHA-256 implementation
 * @param signal - Optional cancellation signal
 *
 * @return Lowercase hexadecimal fingerprint of every source byte
 */
export default async function (
  source: Pick<ReadableStream<Uint8Array>, "pipeTo" | "cancel">,
  digest: FileFingerprintDigest,
  signal?: AbortSignal,
): Promise<string> {
  let chain = new Uint8Array(32);
  const block = new Uint8Array(FILE_FINGERPRINT_BLOCK_BYTES);
  let filled = 0;

  /**
   * Append one complete or final partial block to the chain.
   *
   * @param bytes - Block view that remains unchanged until hashing completes
   */
  async function __append(bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    signal?.throwIfAborted();
    const blockHash = await digest(bytes);
    signal?.throwIfAborted();
    const combined = new Uint8Array(64);
    combined.set(chain);
    combined.set(blockHash, 32);
    chain = new Uint8Array(await digest(combined));
    signal?.throwIfAborted();
  }

  /**
   * Consume one source chunk without retaining previously processed chunks.
   *
   * @description
   * Recursion is limited to the current chunk; the stream controls iteration
   * across the file and waits for each write before starting the next one.
   *
   * @param chunk - Current source bytes
   * @param offset - First unread byte in this chunk
   */
  async function __consume(chunk: Uint8Array, offset = 0): Promise<void> {
    signal?.throwIfAborted();
    const length = Math.min(
      chunk.byteLength - offset,
      block.byteLength - filled,
    );
    block.set(chunk.subarray(offset, offset + length), filled);
    filled += length;
    if (filled === block.byteLength) {
      await __append(block);
      filled = 0;
    }
    if (offset + length < chunk.byteLength) {
      await __consume(chunk, offset + length);
    }
  }

  try {
    await source.pipeTo(
      new WritableStream<Uint8Array>({
        write: (chunk) => __consume(chunk),
        async close() {
          if (filled > 0) {
            await __append(block.subarray(0, filled));
          }
        },
      }),
      signal
        ? {
            signal,
          }
        : undefined,
    );
    signal?.throwIfAborted();
  } catch (error) {
    // A simultaneous write failure and abort can leave the source readable.
    await source.cancel(error).catch(() => undefined);
    throw error;
  }
  return [
    ...chain,
  ]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
