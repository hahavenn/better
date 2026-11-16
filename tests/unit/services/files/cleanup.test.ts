/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__cleanup.js";

const mocks = vi.hoisted(() => ({
  repository: {
    collect: vi.fn(),
    known: vi.fn(),
  },
  storage: {
    exclusive: vi.fn(),
    remove: vi.fn(),
    stale: vi.fn(),
  },
  adapter: {
    getReferencedFiles: vi.fn(),
    getReferencedUploads: vi.fn(),
  },
  adapters: new Map(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/utils/files/storage/index.js", () => ({
  default: mocks.storage,
}));
vi.mock("~~/server/services/files/__consumers/_.js", () => ({
  default: mocks.adapters,
}));

const ERROR = {
  code: CustomError.codes.RETRY,
  message: "retry",
};
let row: ReturnType<typeof descriptor>;

function descriptor() {
  const now = new Date().toISOString();
  return {
    ...createBaseData(),
    consumer: null as string | null,
    userId: "owner",
    fingerprint: "a".repeat(64),
    fileId: null as string | null,
    createdAt: now,
    updatedAt: now,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  row = descriptor();
  mocks.adapters.clear();
  mocks.adapters.set("fixture", mocks.adapter);
  mocks.repository.collect.mockResolvedValue({
    data: [],
  });
  mocks.repository.known.mockResolvedValue({
    data: [],
  });
  mocks.storage.exclusive.mockImplementation(async (_id, run) => await run());
  mocks.storage.stale.mockResolvedValue([]);
  mocks.storage.remove.mockResolvedValue(undefined);
});

describe("FilesService.cleanup", () => {
  it("removes garbage only after a locked second liveness check", async () => {
    mocks.repository.collect.mockResolvedValue({
      data: [
        row.id,
      ],
    });
    mocks.storage.stale.mockResolvedValue([
      row.id,
      "live",
    ]);
    mocks.repository.known
      .mockResolvedValueOnce({
        data: [
          "live",
        ],
      })
      .mockResolvedValue({
        data: [],
      });
    expect(await operation()).toEqual({
      data: null,
    });
    expect(mocks.storage.remove).toHaveBeenCalledExactlyOnceWith(row.id);
    expect(mocks.storage.exclusive).toHaveBeenCalledWith(
      row.id,
      expect.any(Function),
    );
    const callback = mocks.repository.collect.mock.calls[0]?.[0];
    expect(
      await callback({}, "unknown", "files", [
        row.id,
      ]),
    ).toBeNull();
    mocks.adapter.getReferencedFiles.mockResolvedValue([
      row.id,
    ]);
    expect(
      await callback({}, "fixture", "files", [
        row.id,
      ]),
    ).toEqual([
      row.id,
    ]);
  });
  it("retains resources revived before deletion and allows failed removals to retry", async () => {
    mocks.repository.collect.mockResolvedValue({
      data: [
        row.id,
      ],
    });
    mocks.repository.known
      .mockResolvedValueOnce({
        data: [],
      })
      .mockResolvedValueOnce({
        data: [
          row.id,
        ],
      });
    await operation();
    expect(mocks.storage.remove).not.toHaveBeenCalled();
    mocks.repository.known.mockResolvedValue({
      data: [],
    });
    mocks.storage.remove.mockRejectedValueOnce(new Error("disk busy"));
    expect(await operation()).toEqual({
      data: null,
    });
    expect(await operation()).toEqual({
      data: null,
    });
    expect(mocks.storage.remove).toHaveBeenCalledTimes(2);
  });
  it("preserves collect, initial lookup and locked lookup errors", async () => {
    mocks.repository.collect.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation()).toEqual({
      error: ERROR,
    });
    mocks.repository.known.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation()).toEqual({
      error: ERROR,
    });
    mocks.repository.collect.mockResolvedValue({
      data: [
        row.id,
      ],
    });
    mocks.repository.known
      .mockResolvedValueOnce({
        data: [],
      })
      .mockResolvedValueOnce({
        error: ERROR,
      });
    expect(await operation()).toEqual({
      error: ERROR,
    });
  });
});
