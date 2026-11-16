/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__touch.js";

const mocks = vi.hoisted(() => ({
  repository: {
    touch: vi.fn(),
  },
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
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
  mocks.repository.touch.mockResolvedValue({
    data: null,
  });
});

describe("FilesService.touch", () => {
  it("forwards activity and preserves repository errors", async () => {
    expect(await operation(row.id)).toEqual({
      data: null,
    });
    expect(mocks.repository.touch).toHaveBeenCalledWith(row.id);
    mocks.repository.touch.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation(row.id)).toEqual({
      error: ERROR,
    });
  });
});
