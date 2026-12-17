/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__finish.js";

const mocks = vi.hoisted(() => ({
  repository: {
    finish: vi.fn(),
  },
  storage: {
    exclusive: vi.fn(),
    path: vi.fn(),
    store: {
      getUpload: vi.fn(),
    },
  },
  adapter: {
    runFinishTransaction: vi.fn(),
  },
  getUpload: vi.fn(),
  hash: vi.fn(),
  adapters: new Map(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/utils/files/storage/index.js", () => ({
  default: mocks.storage,
}));
vi.mock("~~/server/utils/files/index.js", () => ({
  default: {
    fingerprint: mocks.hash,
  },
}));
vi.mock("~~/server/services/files/__consumers/_.js", () => ({
  default: mocks.adapters,
}));
vi.mock("~~/server/services/files/__getUpload.js", () => ({
  default: mocks.getUpload,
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
  mocks.repository.finish.mockResolvedValue({
    data: {
      fileId: row.id,
    },
  });
  mocks.storage.exclusive.mockImplementation(async (_id, run) => await run());
  mocks.storage.store.getUpload.mockResolvedValue({
    offset: row.size,
    metadata: {
      owner: row.userId,
      reservation: row.createdAt,
    },
  });
  mocks.storage.path.mockReturnValue("private-original");
  mocks.getUpload.mockResolvedValue({
    data: row,
  });
  mocks.hash.mockResolvedValue(row.fingerprint);
});

describe("FilesService.finish", () => {
  it("verifies complete bytes and passes the consumer publication callback atomically", async () => {
    row.consumer = "fixture";
    expect(await operation("owner", row.id)).toEqual({
      data: {
        fileId: row.id,
      },
    });
    expect(mocks.hash).toHaveBeenCalledWith("private-original");
    expect(mocks.repository.finish).toHaveBeenCalledWith(
      row.id,
      "owner",
      mocks.adapter.runFinishTransaction,
    );
    expect(mocks.storage.exclusive).toHaveBeenCalledWith(
      row.id,
      expect.any(Function),
    );
  });
  it("returns the stable completed result without rehashing", async () => {
    row.fileId = row.id;
    expect((await operation("owner", row.id)).data?.fileId).toBe(row.id);
    expect(mocks.hash).not.toHaveBeenCalled();
  });
  it("does not publish incomplete, unbound or changed contents", async () => {
    mocks.storage.store.getUpload.mockResolvedValueOnce({
      offset: row.size - 1,
    });
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.CONFLICT,
    );
    mocks.getUpload.mockResolvedValueOnce({
      data: {
        ...row,
        fingerprint: null,
      },
    });
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.CONFLICT,
    );
    mocks.hash.mockResolvedValueOnce("b".repeat(64));
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.CONFLICT,
    );
    expect(mocks.repository.finish).not.toHaveBeenCalled();
  });
  it("preserves authorization and repository errors and rejects unknown consumers", async () => {
    mocks.getUpload.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    mocks.repository.finish.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    row.consumer = "unknown";
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.RETRY,
    );
  });
});
