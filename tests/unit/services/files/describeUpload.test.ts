/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__describeUpload.js";

const mocks = vi.hoisted(() => ({
  storage: {
    store: {
      getUpload: vi.fn(),
    },
  },
}));
vi.mock("~~/server/utils/files/storage/index.js", () => ({
  default: mocks.storage,
}));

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
  mocks.storage.store.getUpload.mockResolvedValue({
    offset: row.size,
    metadata: {
      owner: row.userId,
      reservation: row.createdAt,
    },
  });
});

describe("FilesService.describeUpload", () => {
  it("returns authoritative disk offset without internal owner or consumer keys", async () => {
    mocks.storage.store.getUpload.mockResolvedValue({
      offset: 2,
      metadata: {
        owner: row.userId,
        reservation: row.createdAt,
      },
    });
    const result = await operation(row);
    expect(result.data).toMatchObject({
      id: row.id,
      offset: 2,
    });
    expect(result.data).not.toHaveProperty("userId");
    expect(result.data).not.toHaveProperty("consumer");
  });
  it("reports zero before disk initialization and rejects a reused disk identity", async () => {
    mocks.storage.store.getUpload.mockRejectedValueOnce(new Error("absent"));
    expect((await operation(row)).data?.offset).toBe(0);
    mocks.storage.store.getUpload.mockResolvedValueOnce({
      offset: 2,
      metadata: {
        owner: "other",
        reservation: row.createdAt,
      },
    });
    expect((await operation(row)).error?.code).toBe(CustomError.codes.CONFLICT);
    mocks.storage.store.getUpload.mockResolvedValueOnce({
      offset: 2,
      metadata: {
        owner: row.userId,
        reservation: "old",
      },
    });
    expect((await operation(row)).error?.code).toBe(CustomError.codes.CONFLICT);
  });
});
