/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__get.js";

const mocks = vi.hoisted(() => ({
  getUpload: vi.fn(),
  describeUpload: vi.fn(),
}));
vi.mock("~~/server/services/files/__getUpload.js", () => ({
  default: mocks.getUpload,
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
  mocks.getUpload.mockResolvedValue({
    data: row,
  });
  mocks.describeUpload.mockResolvedValue({
    data: {
      id: row.id,
      offset: 2,
    },
  });
});

describe("FilesService.get", () => {
  it("describes only an authorized reservation and preserves access errors", async () => {
    expect(await operation("owner", row.id)).toEqual({
      data: {
        id: row.id,
        offset: 2,
      },
    });
    expect(mocks.getUpload).toHaveBeenCalledWith("owner", row.id);
    expect(mocks.describeUpload).toHaveBeenCalledWith(row);
    mocks.getUpload.mockResolvedValue({
      error: ERROR,
    });
    expect(await operation("owner", row.id)).toEqual({
      error: ERROR,
    });
  });
});
