/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__cancel.js";

const mocks = vi.hoisted(() => ({
  repository: {
    list: vi.fn(),
    cancel: vi.fn(),
  },
  storage: {
    exclusive: vi.fn(),
    remove: vi.fn(),
    store: {
      getUpload: vi.fn(),
    },
  },
  access: vi.fn(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/utils/files/storage/index.js", () => ({
  default: mocks.storage,
}));
vi.mock("~~/server/services/files/__checkUploadAccess.js", () => ({
  default: mocks.access,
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
  mocks.repository.list.mockResolvedValue({
    data: [
      row,
    ],
  });
  mocks.repository.cancel.mockResolvedValue({
    data: [
      row,
    ],
  });
  mocks.storage.exclusive.mockImplementation(async (_id, run) => await run());
  mocks.storage.store.getUpload.mockResolvedValue({
    offset: row.size,
    metadata: {
      owner: row.userId,
      reservation: row.createdAt,
    },
  });
  mocks.storage.remove.mockResolvedValue(undefined);
  mocks.access.mockResolvedValue({
    data: null,
  });
});

describe("FilesService.cancel", () => {
  it("removes only matching unfinished bytes and tolerates retryable disk removal failures", async () => {
    expect(await operation("owner", row.id)).toEqual({
      data: null,
    });
    expect(mocks.repository.cancel).toHaveBeenCalledWith(row.id, "owner");
    expect(mocks.storage.remove).toHaveBeenCalledWith(row.id);
    mocks.storage.remove.mockRejectedValueOnce(new Error("disk busy"));
    expect(await operation("owner", row.id)).toEqual({
      data: null,
    });
  });
  it("preserves published or foreign disk resources and propagates access/database errors", async () => {
    mocks.repository.cancel.mockResolvedValueOnce({
      data: [],
    });
    await operation("owner", row.id);
    expect(mocks.storage.remove).not.toHaveBeenCalled();
    mocks.storage.store.getUpload.mockResolvedValueOnce({
      metadata: {
        owner: "other",
      },
    });
    await operation("owner", row.id);
    expect(mocks.storage.remove).not.toHaveBeenCalled();
    mocks.access.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    mocks.repository.cancel.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    mocks.repository.list.mockResolvedValueOnce({
      data: [],
    });
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.NOT_FOUND,
    );
  });
});
