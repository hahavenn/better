/**
 * Fresh private-byte accounting and directory iterator release.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import snapshot from "~~/server/utils/files/capacity/__snapshot.js";

const mocks = vi.hoisted(() => ({
  mkdir: vi.fn(),
  opendir: vi.fn(),
  lstat: vi.fn(),
  statfs: vi.fn(),
}));
vi.mock("node:fs/promises", () => mocks);
vi.mock("~~/server/utils/files/__filesContext.js", () => ({
  default: {
    directory: "/private",
  },
}));

function entry(name: string, parentPath = "/private", symlink = false) {
  return {
    name,
    parentPath,
    isSymbolicLink: () => symlink,
    isFile: () => true,
  };
}
beforeEach(() => {
  vi.resetAllMocks();
  mocks.lstat.mockResolvedValue({
    size: 10,
    isFile: () => true,
  });
  mocks.statfs.mockResolvedValue({
    bsize: 4096n,
    bavail: 10n,
    blocks: 100n,
  });
});

describe("capacity snapshot", () => {
  it("counts nested/orphan/temporary bytes, indexes top-level upload offsets and closes enumeration", async () => {
    const closed = vi.fn();
    mocks.opendir.mockImplementation(() =>
      Promise.resolve(
        (async function* () {
          try {
            yield await Promise.resolve(entry("upload"));
            yield await Promise.resolve(entry("upload.json"));
            yield await Promise.resolve(entry("orphan", "/private/avatars"));
          } finally {
            closed();
          }
        })(),
      ),
    );
    expect(await snapshot()).toEqual({
      usedBytes: 30,
      sizes: new Map([
        [
          "upload",
          10,
        ],
        [
          "upload.json",
          10,
        ],
      ]),
      diskFreeBytes: 40_960,
      diskTotalBytes: 409_600,
    });
    expect(closed).toHaveBeenCalledOnce();
    mocks.lstat.mockResolvedValue({
      size: 20,
      isFile: () => true,
    });
    expect((await snapshot()).usedBytes).toBe(60);
    expect(mocks.opendir).toHaveBeenCalledTimes(2);
  });
  it("ignores concurrently removed files but rejects symlinks and closes the failed iterator", async () => {
    const closed = vi.fn();
    mocks.opendir.mockImplementation(() =>
      Promise.resolve(
        (async function* () {
          try {
            yield await Promise.resolve(entry("missing"));
          } finally {
            closed();
          }
        })(),
      ),
    );
    mocks.lstat.mockRejectedValue({
      code: "ENOENT",
    });
    expect((await snapshot()).usedBytes).toBe(0);
    mocks.opendir.mockImplementation(() =>
      Promise.resolve(
        (async function* () {
          try {
            yield await Promise.resolve(entry("link", "/private", true));
          } finally {
            closed();
          }
        })(),
      ),
    );
    await expect(snapshot()).rejects.toThrow("symlink");
    await vi.waitFor(() => expect(closed).toHaveBeenCalledTimes(2));
  });
  it("rejects changed entries and unsafe byte totals", async () => {
    mocks.opendir.mockImplementation(() =>
      Promise.resolve(
        (async function* () {
          yield await Promise.resolve(entry("file"));
        })(),
      ),
    );
    mocks.lstat.mockResolvedValue({
      size: 1,
      isFile: () => false,
    });
    await expect(snapshot()).rejects.toThrow("changed");
    mocks.lstat.mockResolvedValue({
      size: Number.MAX_SAFE_INTEGER + 1,
      isFile: () => true,
    });
    await expect(snapshot()).rejects.toThrow("precision");
  });
});
