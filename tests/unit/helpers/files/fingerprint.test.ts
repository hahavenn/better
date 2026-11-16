/**
 * Tests for files.
 *
 * @module-tag files
 */
import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

import { FILE_FINGERPRINT_BLOCK_BYTES } from "~~/shared/constants/files.js";

import fingerprint from "~~/shared/helpers/files/fingerprint.js";

const digest = (bytes: Uint8Array) =>
  Promise.resolve(new Uint8Array(createHash("sha256").update(bytes).digest()));

/**
 * Hash independently sliced blocks without the production streaming helper.
 *
 * @param bytes - Complete test source
 * @return Expected chained identity
 */
function reference(bytes: Uint8Array) {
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

function stream(chunks: Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(chunk);
      }
      controller.close();
    },
  });
}

describe("streamed file fingerprint", () => {
  it.each([
    0,
    1,
    FILE_FINGERPRINT_BLOCK_BYTES - 1,
    FILE_FINGERPRINT_BLOCK_BYTES,
    FILE_FINGERPRINT_BLOCK_BYTES + 1,
    FILE_FINGERPRINT_BLOCK_BYTES * 2 + 19,
  ])("matches independently hashed blocks for %i bytes", async (length) => {
    const bytes = new Uint8Array(length).fill(37);
    const chunks = [
      bytes.subarray(0, 7),
      bytes.subarray(7, 4099),
      bytes.subarray(4099),
    ];
    expect(await fingerprint(stream(chunks), digest)).toBe(reference(bytes));
    expect(
      await fingerprint(
        stream([
          bytes,
        ]),
        digest,
      ),
    ).toBe(reference(bytes));
  });

  it("detects changes after the first complete block", async () => {
    const first = new Uint8Array(FILE_FINGERPRINT_BLOCK_BYTES + 3);
    const second = first.slice();
    second[second.length - 1] = 1;
    expect(
      await fingerprint(
        stream([
          first,
        ]),
        digest,
      ),
    ).not.toBe(
      await fingerprint(
        stream([
          second,
        ]),
        digest,
      ),
    );
  });

  it("cancels a failed source and preserves its read error", async () => {
    const error = new Error("read failed");
    const source = stream([]);
    vi.spyOn(source, "pipeTo").mockRejectedValue(error);
    const cancel = vi.spyOn(source, "cancel").mockResolvedValue();
    await expect(fingerprint(source, digest)).rejects.toBe(error);
    expect(cancel).toHaveBeenCalledWith(error);
  });

  it("stops hashing after cancellation and propagates digest failures", async () => {
    const controller = new AbortController();
    const hash = vi.fn(async (bytes: Uint8Array) => {
      controller.abort();
      return await digest(bytes);
    });
    await expect(
      fingerprint(
        stream([
          new Uint8Array(3),
        ]),
        hash,
        controller.signal,
      ),
    ).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(hash).toHaveBeenCalledTimes(1);
    const error = new Error("digest failed");
    await expect(
      fingerprint(
        stream([
          new Uint8Array(3),
        ]),
        vi.fn().mockRejectedValue(error),
      ),
    ).rejects.toBe(error);
  });
});
