/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";
import createBaseData from "~~/tests/helpers/files/__createBaseData.js";

import operation from "~~/server/services/files/__setFingerprint.js";

const mocks = vi.hoisted(() => ({
  repository: {
    fingerprint: vi.fn(),
  },
  storage: {
    exclusive: vi.fn(),
    create: vi.fn(),
    store: {
      getUpload: vi.fn(),
    },
  },
  getUpload: vi.fn(),
  hash: vi.fn(),
}));
vi.mock("~~/server/repositories/files/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/services/storage/index.js", () => ({
  default: {
    write: async (_sizes: number[], run: () => Promise<unknown>) => ({
      data: await run(),
    }),
  },
}));
vi.mock("~~/server/utils/files/storage/index.js", () => ({
  default: mocks.storage,
}));
vi.mock("~~/server/utils/files/index.js", () => ({
  default: {
    fingerprint: mocks.hash,
  },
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
  mocks.repository.fingerprint.mockResolvedValue({
    data: row,
  });
  mocks.storage.exclusive.mockImplementation(async (_id, run) => await run());
  mocks.storage.store.getUpload.mockResolvedValue({
    offset: row.size,
    metadata: {
      owner: row.userId,
      reservation: row.createdAt,
    },
  });
  mocks.storage.create.mockResolvedValue(undefined);
  mocks.getUpload.mockResolvedValue({
    data: row,
  });
  mocks.hash.mockResolvedValue(row.fingerprint);
});

describe("FilesService.setFingerprint", () => {
  it("binds and initializes bytes only when absent, under the resource lock", async () => {
    mocks.storage.store.getUpload.mockResolvedValue(null);
    expect(await operation("owner", row.id, row.fingerprint)).toEqual({
      data: null,
    });
    expect(mocks.repository.fingerprint).toHaveBeenCalledWith(
      row.id,
      row.fingerprint,
    );
    expect(mocks.storage.create).toHaveBeenCalledWith(row.id, row.size, {
      owner: row.userId,
      reservation: row.createdAt,
    });
    mocks.storage.create.mockClear();
    mocks.storage.store.getUpload.mockResolvedValue({
      offset: 2,
      metadata: {
        owner: row.userId,
        reservation: row.createdAt,
      },
    });
    await operation("owner", row.id, row.fingerprint);
    expect(mocks.storage.create).not.toHaveBeenCalled();
  });
  it("rejects changed fingerprints and foreign disk identities without truncating bytes", async () => {
    mocks.repository.fingerprint.mockResolvedValueOnce({
      data: undefined,
    });
    expect(
      (await operation("owner", row.id, row.fingerprint)).error?.code,
    ).toBe(CustomError.codes.CONFLICT);
    mocks.storage.store.getUpload.mockResolvedValueOnce({
      metadata: {
        owner: "other",
      },
    });
    expect(
      (await operation("owner", row.id, row.fingerprint)).error?.code,
    ).toBe(CustomError.codes.CONFLICT);
    expect(mocks.storage.create).not.toHaveBeenCalled();
    mocks.getUpload.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id, row.fingerprint)).toEqual({
      error: ERROR,
    });
    mocks.repository.fingerprint.mockResolvedValueOnce({
      error: ERROR,
    });
    expect(await operation("owner", row.id, row.fingerprint)).toEqual({
      error: ERROR,
    });
  });
});
