/**
 * Per-chunk capacity validation and late stream cancellation.
 *
 * @module-tag files
 */
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import guard from "~~/server/utils/files/capacity/__guard.js";
import context from "~~/server/utils/files/capacity/__writeContext.js";

const mocks = vi.hoisted(() => ({
  statfs: vi.fn(),
}));
vi.mock("node:fs/promises", () => ({
  statfs: mocks.statfs,
}));
vi.mock("~~/server/utils/files/__filesContext.js", () => ({
  default: {
    directory: "/private",
  },
}));
beforeEach(() => mocks.statfs.mockReset());

async function transfer() {
  const chunks: Buffer[] = [];
  await pipeline(
    Readable.from([
      Buffer.from("data"),
    ]),
    guard(),
    new Writable({
      write(chunk, _encoding, done) {
        chunks.push(chunk);
        done();
      },
    }),
  );
  return Buffer.concat(chunks).toString();
}

describe("stream reserve guard", () => {
  it("rounds each chunk to blocks plus metadata and accepts the exact free-space boundary", async () => {
    mocks.statfs.mockResolvedValue({
      bsize: 4096n,
      bavail: 3n,
    });
    await expect(
      context.run(
        {
          reserveBytes: 4096,
        },
        transfer,
      ),
    ).resolves.toBe("data");
    expect(mocks.statfs).toHaveBeenCalledWith("/private", {
      bigint: true,
    });
    mocks.statfs.mockResolvedValue({
      bsize: 4096n,
      bavail: 2n,
    });
    await expect(
      context.run(
        {
          reserveBytes: 4096,
        },
        transfer,
      ),
    ).rejects.toMatchObject({
      message: STORAGE_MESSAGES.DISK,
    });
  });
  it("fails closed without admission", async () => {
    await expect(transfer()).rejects.toMatchObject({
      message: STORAGE_MESSAGES.UNAVAILABLE,
    });
    expect(mocks.statfs).not.toHaveBeenCalled();
  });
  it("fails closed when inspection fails", async () => {
    mocks.statfs.mockRejectedValueOnce({
      code: "EACCES",
    });
    await expect(
      context.run(
        {
          reserveBytes: 0,
        },
        transfer,
      ),
    ).rejects.toMatchObject({
      message: STORAGE_MESSAGES.UNAVAILABLE,
    });
  });
  it("does not forward a late free-space response after cancellation", async () => {
    const response = Promise.withResolvers<{
      bsize: bigint;
      bavail: bigint;
    }>();
    mocks.statfs.mockReturnValue(response.promise);
    const checked = guard();
    const received = vi.fn();
    checked.on("data", received);
    context.run(
      {
        reserveBytes: 0,
      },
      () => checked.write(Buffer.from("data")),
    );
    checked.destroy();
    response.resolve({
      bsize: 4096n,
      bavail: 10n,
    });
    await response.promise;
    await Promise.resolve();
    expect(received).not.toHaveBeenCalled();
    expect(checked.destroyed).toBe(true);
  });
});
