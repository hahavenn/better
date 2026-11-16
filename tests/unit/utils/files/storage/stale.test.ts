/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import operation from "~~/server/utils/files/storage/__stale.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

const mocks = vi.hoisted(() => ({
  mkdir: vi.fn(),
  open: vi.fn(),
  rm: vi.fn(),
  readdir: vi.fn(),
  stat: vi.fn(),
  set: vi.fn(),
  remove: vi.fn(),
  lock: vi.fn(),
  unlock: vi.fn(),
  close: vi.fn(),
}));
vi.mock("node:fs/promises", () => ({
  mkdir: mocks.mkdir,
  open: mocks.open,
  rm: mocks.rm,
  readdir: mocks.readdir,
  stat: mocks.stat,
}));
vi.mock("~~/server/utils/files/storage/__context.js", () => ({
  default: {
    directory: "/private/test-originals",
    store: {
      configstore: {
        set: mocks.set,
        delete: mocks.remove,
      },
    },
    locker: {
      newLock: () => ({
        lock: mocks.lock,
        unlock: mocks.unlock,
      }),
    },
  },
}));
const ID = createBaseData().id;
beforeEach(() => {
  vi.resetAllMocks();
  mocks.open.mockResolvedValue({
    close: mocks.close,
  });
  mocks.mkdir.mockResolvedValue(undefined);
  mocks.rm.mockResolvedValue(undefined);
  mocks.remove.mockResolvedValue(undefined);
});

describe("file storage stale", () => {
  it("deduplicates original/metadata candidates, retains fresh entries and ignores unrelated names", async () => {
    const fresh = createBaseData().id;
    mocks.readdir.mockResolvedValue([
      ID,
      `${ID}.json`,
      fresh,
      "unrelated",
    ]);
    mocks.stat.mockImplementation((path) =>
      Promise.resolve({
        mtimeMs: Date.now() - (path.includes(fresh) ? 10 : 60_001),
      }),
    );
    expect(await operation()).toEqual([
      ID,
    ]);
  });
  it("finds old orphan metadata when its original is absent", async () => {
    mocks.readdir.mockResolvedValue([
      `${ID}.json`,
    ]);
    mocks.stat.mockImplementation((path) => {
      if (!path.endsWith(".json")) {
        return Promise.reject(new Error("missing"));
      }
      return Promise.resolve({
        mtimeMs: Date.now() - 60_001,
      });
    });
    expect(await operation()).toEqual([
      ID,
    ]);
  });
});
