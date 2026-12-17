/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__create.js";

const mocks = vi.hoisted(() => ({
  repository: {
    create: vi.fn(),
  },
  describeUpload: vi.fn(),
  adapters: new Map(),
  reserve: vi.fn(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/services/storage/index.js", () => ({
  default: {
    reserve: mocks.reserve,
  },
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
  mocks.reserve.mockImplementation(
    async (_owner: string, _input: unknown, run: () => Promise<unknown>) =>
      await run(),
  );
  row = descriptor();
  mocks.adapters.clear();
  mocks.adapters.set("fixture", {});
  mocks.repository.create.mockResolvedValue({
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
});

describe("FilesService.create", () => {
  it("applies shared admission before persisting or describing a new batch", async () => {
    const error = CustomError.create({
      code: CustomError.codes.STORAGE,
      message: "File storage quota exceeded",
    });
    mocks.reserve.mockResolvedValue({
      error,
    });
    const input = {
      files: [
        createBaseData(),
      ],
    };
    expect(await operation("owner", input)).toEqual({
      error,
    });
    expect(mocks.reserve).toHaveBeenCalledWith(
      "owner",
      input,
      expect.any(Function),
    );
    expect(mocks.repository.create).not.toHaveBeenCalled();
    expect(mocks.describeUpload).not.toHaveBeenCalled();
  });
  it("passes generic descriptors and server-owned options then describes records", async () => {
    const input = {
      files: [
        createBaseData(),
      ],
    };
    expect((await operation("owner", input)).data).toEqual([
      {
        id: row.id,
        offset: 2,
      },
    ]);
    expect(mocks.repository.create).toHaveBeenCalledWith("owner", input, {
      consumer: null,
    });
    const runCreateTransaction = vi.fn();
    await operation("owner", input, {
      consumer: "fixture",
      runCreateTransaction,
    });
    expect(mocks.repository.create).toHaveBeenLastCalledWith("owner", input, {
      consumer: "fixture",
      runCreateTransaction,
    });
  });
  it("rejects unavailable consumers and preserves reservation/description errors", async () => {
    expect(
      (
        await operation(
          "owner",
          {
            files: [],
          },
          {
            consumer: "unknown",
          },
        )
      ).error?.code,
    ).toBe(CustomError.codes.RETRY);
    expect(mocks.repository.create).not.toHaveBeenCalled();
    mocks.repository.create.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(
      await operation("owner", {
        files: [],
      }),
    ).toEqual({
      error: ERROR,
    });
    mocks.describeUpload.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(
      await operation("owner", {
        files: [],
      }),
    ).toEqual({
      error: ERROR,
    });
  });
});
