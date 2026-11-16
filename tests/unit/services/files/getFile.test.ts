/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__getFile.js";

const mocks = vi.hoisted(() => ({
  repository: {
    getFile: vi.fn(),
  },
  adapter: {
    hasFileReference: vi.fn(),
  },
  adapters: new Map(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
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
  mocks.repository.getFile.mockResolvedValue({
    data: {
      file: row,
      consumer: null,
    },
  });
  mocks.adapter.hasFileReference.mockResolvedValue({
    data: true,
  });
});

describe("FilesService.getFile", () => {
  it("returns owned independent originals and checks references for managed originals", async () => {
    expect(await operation("owner", row.id)).toEqual({
      data: row,
    });
    expect(mocks.repository.getFile).toHaveBeenCalledWith(row.id, "owner");
    mocks.repository.getFile.mockResolvedValue({
      data: {
        file: row,
        consumer: "fixture",
      },
    });
    expect(await operation("owner", row.id)).toEqual({
      data: row,
    });
    expect(mocks.adapter.hasFileReference).toHaveBeenCalledWith(
      "owner",
      row.id,
    );
  });
  it("preserves repository/reference failures and conceals originals without a live reference", async () => {
    mocks.repository.getFile.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    mocks.repository.getFile.mockResolvedValueOnce({
      data: undefined,
    });
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.NOT_FOUND,
    );
    mocks.repository.getFile.mockResolvedValue({
      data: {
        file: row,
        consumer: "fixture",
      },
    });
    mocks.adapter.hasFileReference.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
    mocks.adapter.hasFileReference.mockResolvedValueOnce({
      data: false,
    });
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.NOT_FOUND,
    );
    mocks.adapters.clear();
    expect((await operation("owner", row.id)).error?.code).toBe(
      CustomError.codes.RETRY,
    );
  });
});
