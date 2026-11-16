/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__checkUploadAccess.js";

const mocks = vi.hoisted(() => ({
  adapter: {
    getAccessibleUploadIds: vi.fn(),
  },
  adapters: new Map(),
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
  mocks.adapter.getAccessibleUploadIds.mockResolvedValue({
    data: [
      row.id,
    ],
  });
});

describe("FilesService.checkUploadAccess", () => {
  it("allows independent uploads without a consumer lookup", async () => {
    expect(await operation(row)).toEqual({
      data: null,
    });
    expect(mocks.adapter.getAccessibleUploadIds).not.toHaveBeenCalled();
  });
  it("checks live bindings and distinguishes unavailable consumers from absent destinations", async () => {
    row.consumer = "fixture";
    expect(await operation(row)).toEqual({
      data: null,
    });
    expect(mocks.adapter.getAccessibleUploadIds).toHaveBeenCalledWith("owner", [
      row.id,
    ]);
    mocks.adapter.getAccessibleUploadIds.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation(row)).toEqual({
      error: ERROR,
    });
    mocks.adapter.getAccessibleUploadIds.mockResolvedValueOnce({
      data: [],
    });
    expect((await operation(row)).error?.code).toBe(
      CustomError.codes.NOT_FOUND,
    );
    row.consumer = "unknown";
    expect((await operation(row)).error?.code).toBe(CustomError.codes.RETRY);
  });
});
