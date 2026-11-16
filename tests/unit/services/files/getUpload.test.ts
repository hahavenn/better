/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__getUpload.js";

const mocks = vi.hoisted(() => ({
  repository: {
    list: vi.fn(),
  },
  access: vi.fn(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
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
  mocks.access.mockResolvedValue({
    data: null,
  });
});

describe("FilesService.getUpload", () => {
  it("loads owned records and preserves database errors", async () => {
    expect(await operation("owner", row.id)).toEqual({
      data: row,
    });
    expect(mocks.repository.list).toHaveBeenCalledWith("owner", row.id);
    mocks.repository.list.mockResolvedValue({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
  });
  it("rejects missing, inaccessible and expired unfinished records", async () => {
    mocks.repository.list.mockResolvedValueOnce({
      data: [],
    });
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.NOT_FOUND,
    );
    mocks.access.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    row.updatedAt = new Date(Date.now() - 8 * 86_400_000).toISOString();
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.EXPIRED,
    );
    row.fileId = row.id;
    expect(await operation("owner", row.id)).toEqual({
      data: row,
    });
  });
});
