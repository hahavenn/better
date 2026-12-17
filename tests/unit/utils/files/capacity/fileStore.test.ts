/**
 * tus error preservation and bounded pipeline ownership.
 *
 * @module-tag files
 */
import { Readable, Writable } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import CapacityFileStore from "~~/server/utils/files/capacity/__fileStore.js";
import context from "~~/server/utils/files/capacity/__writeContext.js";

const mocks = vi.hoisted(() => ({
  createWriteStream: vi.fn(),
  statfs: vi.fn(),
}));
vi.mock("node:fs", () => ({
  createWriteStream: mocks.createWriteStream,
}));
vi.mock("node:fs/promises", () => ({
  statfs: mocks.statfs,
}));
vi.mock("~~/server/utils/files/__filesContext.js", () => ({
  default: {
    directory: "/private",
  },
}));
vi.mock("@tus/file-store", () => ({
  FileStore: class {
    directory: string;
    constructor(options: {
      directory: string;
    }) {
      this.directory = options.directory;
    }
  },
}));
beforeEach(() => {
  vi.resetAllMocks();
  mocks.statfs.mockResolvedValue({
    bsize: 4096n,
    bavail: 100n,
  });
});
describe("CapacityFileStore", () => {
  it("appends at the existing offset without truncating and returns the acknowledged offset", async () => {
    const chunks: Buffer[] = [];
    const destination = new Writable({
      write(chunk, _encoding, done) {
        chunks.push(chunk);
        done();
      },
    });
    mocks.createWriteStream.mockReturnValue(destination);
    const store = new CapacityFileStore({
      directory: "/private",
    });
    expect(
      await context.run(
        {
          reserveBytes: 0,
        },
        () =>
          store.write(
            Readable.from([
              Buffer.from("data"),
            ]),
            "upload",
            7,
          ),
      ),
    ).toBe(11);
    expect(Buffer.concat(chunks).toString()).toBe("data");
    expect(mocks.createWriteStream).toHaveBeenCalledWith("/private/upload", {
      flags: "r+",
      start: 7,
    });
    expect(destination.destroyed).toBe(true);
  });
  it.each([
    "ENOSPC",
    "EDQUOT",
  ])(
    "retains partial bytes and exposes %s as 507 while destroying the pipeline",
    async (code) => {
      const saved: Buffer[] = [];
      const source = Readable.from([
        Buffer.from("first"),
        Buffer.from("second"),
      ]);
      const destination = new Writable({
        write(chunk, _encoding, done) {
          if (saved.length > 0) {
            done(
              Object.assign(new Error("write failure"), {
                code,
              }),
            );
          } else {
            saved.push(chunk);
            done();
          }
        },
      });
      mocks.createWriteStream.mockReturnValue(destination);
      const store = new CapacityFileStore({
        directory: "/private",
      });
      await expect(
        context.run(
          {
            reserveBytes: 0,
          },
          () => store.write(source, "upload", 0),
        ),
      ).rejects.toMatchObject({
        status_code: 507,
        body: STORAGE_MESSAGES.DISK,
      });
      expect(Buffer.concat(saved).toString()).toBe("first");
      expect(destination.destroyed).toBe(true);
      expect(source.destroyed).toBe(true);
    },
  );
  it("preserves unrelated pipeline failures without pretending capacity was exhausted", async () => {
    const error = new Error("connection closed");
    mocks.createWriteStream.mockReturnValue(
      new Writable({
        write(_chunk, _encoding, done) {
          done(error);
        },
      }),
    );
    const store = new CapacityFileStore({
      directory: "/private",
    });
    await expect(
      context.run(
        {
          reserveBytes: 0,
        },
        () =>
          store.write(
            Readable.from([
              Buffer.from("x"),
            ]),
            "upload",
            0,
          ),
      ),
    ).rejects.toBe(error);
  });
});
