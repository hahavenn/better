/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__list.js";

const mocks = vi.hoisted(() => ({
  repository: {
    list: vi.fn(),
  },
  adapter: {
    getAccessibleUploadIds: vi.fn(),
  },
  describeUpload: vi.fn(),
  adapters: new Map(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/services/files/__consumers/_.js", () => ({
  default: mocks.adapters,
}));
vi.mock("~~/server/services/files/__describeUpload.js", () => ({
  default: mocks.describeUpload,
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
  mocks.repository.list.mockResolvedValue({
    data: [
      row,
    ],
  });
  mocks.describeUpload.mockResolvedValue({
    data: {
      id: row.id,
      offset: 2,
    },
  });
  mocks.adapter.getAccessibleUploadIds.mockResolvedValue({
    data: [
      row.id,
    ],
  });
});

describe("FilesService.list", () => {
  it("excludes expired or unavailable destinations and batches managed access checks", async () => {
    const expired = {
      ...row,
      id: "expired",
      updatedAt: new Date(Date.now() - 8 * 86_400_000).toISOString(),
    };
    const unknown = {
      ...row,
      id: "unknown",
      consumer: "unknown",
    };
    row.consumer = "fixture";
    mocks.repository.list.mockResolvedValue({
      data: [
        row,
        expired,
        unknown,
      ],
    });
    expect((await operation("owner")).data).toEqual([
      {
        id: row.id,
        offset: 2,
      },
    ]);
    expect(mocks.adapter.getAccessibleUploadIds).toHaveBeenCalledWith("owner", [
      row.id,
    ]);
    expect(mocks.describeUpload).toHaveBeenCalledOnce();
  });
  it("preserves repository, consumer and disk description errors", async () => {
    mocks.repository.list.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner")).toEqual({
      error: ERROR,
    });
    row.consumer = "fixture";
    mocks.adapter.getAccessibleUploadIds.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner")).toEqual({
      error: ERROR,
    });
    mocks.describeUpload.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner")).toEqual({
      error: ERROR,
    });
  });
});
