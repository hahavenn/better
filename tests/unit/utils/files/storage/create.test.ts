/**
 * Tests for files.
 *
 * @module-tag files
 */
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import operation from "~~/server/utils/files/storage/__create.js";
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

describe("file storage create", () => {
  it("exclusively creates a private original and commits owner metadata", async () => {
    await operation(ID, 4, {
      owner: "owner",
      reservation: "date",
    });
    expect(mocks.open).toHaveBeenCalledWith(
      join("/private/test-originals", ID),
      "wx",
      0o600,
    );
    expect(mocks.close).toHaveBeenCalledOnce();
    expect(mocks.set.mock.calls[0]?.[1]).toMatchObject({
      id: ID,
      size: 4,
      offset: 0,
      metadata: {
        owner: "owner",
        reservation: "date",
      },
    });
  });
  it("does not truncate or remove an existing source and rolls back only new partial initialization", async () => {
    const exists = Object.assign(new Error("exists"), {
      code: "EEXIST",
    });
    mocks.open.mockRejectedValueOnce(exists);
    await expect(operation(ID, 4, {})).rejects.toBe(exists);
    expect(mocks.rm).not.toHaveBeenCalled();
    const error = new Error("metadata failed");
    mocks.set.mockRejectedValueOnce(error);
    await expect(operation(ID, 4, {})).rejects.toBe(error);
    expect(mocks.rm).toHaveBeenCalledWith(join("/private/test-originals", ID), {
      force: true,
    });
    expect(mocks.remove).toHaveBeenCalledWith(ID);
  });
});
