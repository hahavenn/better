/**
 * Tests for files.
 *
 * @module-tag files
 */
import { Readable } from "node:stream";
import { describe, expect, it, vi } from "vitest";

import browserFingerprint from "~~/app/utils/uploads/fingerprint.js";
import serverFingerprint from "~~/server/utils/files/fingerprint.js";
import reference from "~~/tests/helpers/files/__fingerprint.js";

const mocks = vi.hoisted(() => ({
  read: vi.fn(),
}));
vi.mock("node:fs", () => ({
  createReadStream: mocks.read,
}));

describe("file fingerprint adapters", () => {
  it("hashes every byte identically in browser and server adapters", async () => {
    const bytes = new Uint8Array(8_388_608 + 1).fill(17);
    const stream = Readable.from([
      bytes.subarray(0, 1),
      bytes.subarray(1),
    ]);
    const destroy = vi.spyOn(stream, "destroy");
    mocks.read.mockReturnValue(stream);
    const expected = reference(bytes);
    expect(
      await browserFingerprint(
        new File(
          [
            bytes,
          ],
          "source",
        ),
        new AbortController().signal,
      ),
    ).toBe(expected);
    expect(await serverFingerprint("private-source")).toBe(expected);
    expect(destroy).toHaveBeenCalled();
  });

  it("destroys an owned server stream when reading fails", async () => {
    const error = new Error("read failed");
    const stream = new Readable({
      read() {
        this.destroy(error);
      },
    });
    const destroy = vi.spyOn(stream, "destroy");
    mocks.read.mockReturnValue(stream);
    await expect(serverFingerprint("private-source")).rejects.toBe(error);
    expect(destroy).toHaveBeenCalled();
  });
});
