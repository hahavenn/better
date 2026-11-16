/**
 * Tests for files.
 *
 * @module-tag files
 */
import { join } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

import operation from "~~/server/utils/files/storage/__path.js";
import CustomError from "~~/shared/helpers/error/customError.js";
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

describe("file storage path", () => {
  it("resolves only UUIDs inside the private directory", () => {
    expect(operation(ID)).toBe(join("/private/test-originals", ID));
    const invalidIdentifier = expect.objectContaining({
      code: CustomError.codes.INVALID,
      message: "Invalid file identifier",
    });
    expect(() => operation("../secret")).toThrowError(invalidIdentifier);
    expect(() => operation("/tmp/file")).toThrowError(invalidIdentifier);
  });
});
