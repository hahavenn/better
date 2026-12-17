/**
 * Storage admission, accounting and password-confirmed policy changes.
 *
 * @module-tag admin
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import { UPLOAD_METADATA_RESERVE_BYTES } from "~~/server/constants/files.js";
import { STORAGE_MESSAGES } from "~~/shared/constants/storage.js";

import writeContext from "~~/server/utils/files/capacity/__writeContext.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import service from "~~/server/services/storage/index.js";

const mocks = vi.hoisted(() => ({
  snapshot: vi.fn(),
  exclusive: vi.fn(),
  password: vi.fn(),
  repository: {
    getSettings: vi.fn(),
    reservations: vi.fn(),
    update: vi.fn(),
    databaseSize: vi.fn(),
  },
}));
vi.mock("~~/server/utils/files/capacity/index.js", () => ({
  default: {
    snapshot: mocks.snapshot,
    exclusive: mocks.exclusive,
  },
}));
vi.mock("~~/server/repositories/storage/index.js", () => ({
  default: mocks.repository,
}));
vi.mock("~~/server/services/users/index.js", () => ({
  default: {
    verifyCurrentPassword: mocks.password,
  },
}));

const SETTINGS = {
  maxFileBytes: 100,
  maxStorageBytes: 1_000_000,
  reserveBytes: 1000,
  revision: 0,
};
const DISK = {
  usedBytes: 200,
  diskFreeBytes: 2_000_000,
  diskTotalBytes: 3_000_000,
  sizes: new Map<string, number>(),
};
const INPUT = {
  ...SETTINGS,
  password: "current-password",
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.exclusive.mockImplementation(async (run) => await run());
  mocks.snapshot.mockResolvedValue({
    ...DISK,
    sizes: new Map(),
  });
  mocks.repository.getSettings.mockResolvedValue({
    ...SETTINGS,
  });
  mocks.repository.reservations.mockResolvedValue([]);
  mocks.repository.update.mockResolvedValue(true);
  mocks.repository.databaseSize.mockResolvedValue(500);
  mocks.password.mockResolvedValue({
    data: null,
  });
});

describe("StorageService.overview", () => {
  it("counts partial originals and metadata exactly once, and includes orphans in used bytes", async () => {
    mocks.repository.reservations.mockResolvedValue([
      {
        id: "upload",
        size: 100,
        userId: "owner",
        fileId: null,
      },
      {
        id: "published",
        size: 100,
        userId: "owner",
        fileId: "file",
      },
    ]);
    mocks.snapshot.mockResolvedValue({
      ...DISK,
      sizes: new Map([
        [
          "upload",
          40,
        ],
        [
          "upload.json",
          10,
        ],
      ]),
    });
    const promised = 60 + UPLOAD_METADATA_RESERVE_BYTES - 10;
    const result = await service.overview();
    expect(result.data).toMatchObject({
      settings: SETTINGS,
      databaseBytes: 500,
      capacity: {
        usedBytes: 200,
        reservedBytes: promised,
        availableBytes: SETTINGS.maxStorageBytes - 200 - promised,
      },
    });
    expect(mocks.repository.reservations).toHaveBeenCalledWith([]);
    expect(
      mocks.repository.databaseSize.mock.invocationCallOrder[0],
    ).toBeGreaterThan(mocks.snapshot.mock.invocationCallOrder[0] ?? 0);
  });

  it("clamps exhausted capacity at zero and limits availability by the disk reserve", async () => {
    mocks.snapshot.mockResolvedValue({
      ...DISK,
      diskFreeBytes: 1020,
    });
    expect((await service.overview()).data?.capacity?.availableBytes).toBe(20);
    mocks.snapshot.mockResolvedValue({
      ...DISK,
      diskFreeBytes: 900,
    });
    expect((await service.overview()).data?.capacity?.availableBytes).toBe(0);
  });

  it("keeps settings readable when the filesystem is unavailable and releases the lock before the optional database query", async () => {
    let owned = false;
    mocks.exclusive.mockImplementation(async (run) => {
      owned = true;
      try {
        return await run();
      } finally {
        owned = false;
      }
    });
    mocks.snapshot.mockRejectedValue(new Error("unavailable"));
    mocks.repository.databaseSize.mockImplementation(() => {
      expect(owned).toBe(false);
      return Promise.resolve(null);
    });
    expect(await service.overview()).toEqual({
      data: {
        settings: SETTINGS,
        capacity: null,
        databaseBytes: null,
      },
    });
  });

  it("refuses unsafe accounting and preserves persistence failures", async () => {
    mocks.snapshot.mockResolvedValue({
      ...DISK,
      usedBytes: Number.MAX_SAFE_INTEGER + 1,
    });
    expect((await service.overview()).data?.capacity).toBeNull();
    const failure = CustomError.create({
      code: CustomError.codes.RETRY,
      message: "busy",
    });
    mocks.repository.getSettings.mockRejectedValue(failure);
    expect(await service.overview()).toEqual({
      error: failure,
    });
  });
});

describe("StorageService.reserve", () => {
  const file = {
    id: "upload",
    name: "file.bin",
    mime: "application/octet-stream",
    size: 100,
  };
  it("admits a batch including metadata before persisting it and forwards the exact result", async () => {
    const operation = vi.fn().mockResolvedValue({
      data: [
        file,
      ],
    });
    expect(
      await service.reserve(
        "owner",
        {
          files: [
            file,
          ],
        },
        operation,
      ),
    ).toEqual({
      data: [
        file,
      ],
    });
    expect(mocks.repository.reservations).toHaveBeenCalledWith([
      file.id,
    ]);
    expect(operation).toHaveBeenCalledExactlyOnceWith();
    mocks.repository.getSettings.mockResolvedValue({
      ...SETTINGS,
      maxStorageBytes:
        DISK.usedBytes + file.size + UPLOAD_METADATA_RESERVE_BYTES - 1,
    });
    operation.mockClear();
    expect(
      (
        await service.reserve(
          "owner",
          {
            files: [
              file,
            ],
          },
          operation,
        )
      ).error,
    ).toMatchObject({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.QUOTA,
    });
    expect(operation).not.toHaveBeenCalled();
  });

  it("keeps an accepted owner's retry valid after lowering the individual file limit", async () => {
    mocks.repository.reservations.mockResolvedValue([
      {
        ...file,
        userId: "owner",
        fileId: null,
      },
    ]);
    mocks.repository.getSettings.mockResolvedValue({
      ...SETTINGS,
      maxFileBytes: 1,
    });
    const operation = vi.fn().mockResolvedValue({
      data: file,
    });
    expect(
      await service.reserve(
        "owner",
        {
          files: [
            file,
          ],
        },
        operation,
      ),
    ).toEqual({
      data: file,
    });
    mocks.repository.reservations.mockResolvedValue([
      {
        ...file,
        userId: "other",
        fileId: null,
      },
    ]);
    operation.mockClear();
    expect(
      (
        await service.reserve(
          "owner",
          {
            files: [
              file,
            ],
          },
          operation,
        )
      ).error?.code,
    ).toBe(CustomError.codes.NOT_FOUND);
    expect(operation).not.toHaveBeenCalled();
  });

  it("rejects a new oversized file without persisting anything", async () => {
    const operation = vi.fn();
    expect(
      (
        await service.reserve(
          "owner",
          {
            files: [
              {
                ...file,
                size: 101,
              },
            ],
          },
          operation,
        )
      ).error?.code,
    ).toBe(CustomError.codes.TOO_LARGE);
    expect(operation).not.toHaveBeenCalled();
  });
});

describe("StorageService.write", () => {
  it("owns the write context until settlement and releases it on success and failure", async () => {
    await expect(
      service.write(
        [
          100,
        ],
        async () => {
          expect(writeContext.getStore()).toEqual({
            reserveBytes: SETTINGS.reserveBytes,
          });
          await Promise.resolve();
          expect(writeContext.getStore()?.reserveBytes).toBe(1000);
          return "published";
        },
      ),
    ).resolves.toEqual({
      data: "published",
    });
    expect(writeContext.getStore()).toBeUndefined();
    expect(
      (
        await service.write([], () =>
          Promise.reject(
            Object.assign(new Error("disk"), {
              code: "ENOSPC",
            }),
          ),
        )
      ).error,
    ).toMatchObject({
      code: CustomError.codes.STORAGE,
      message: STORAGE_MESSAGES.DISK,
    });
    expect(writeContext.getStore()).toBeUndefined();
    expect(
      (await service.write([], () => Promise.reject(new Error("private SQL"))))
        .error,
    ).toEqual({
      code: CustomError.codes.FATAL,
      message: "Storage operation failed",
    });
  });

  it("checks individual sizes and actual free space before invoking the writer", async () => {
    const operation = vi.fn();
    expect(
      (
        await service.write(
          [
            101,
          ],
          operation,
        )
      ).error?.code,
    ).toBe(CustomError.codes.TOO_LARGE);
    mocks.snapshot.mockResolvedValue({
      ...DISK,
      diskFreeBytes: 1099,
    });
    expect(
      (
        await service.write(
          [
            100,
          ],
          operation,
        )
      ).error?.message,
    ).toBe(STORAGE_MESSAGES.DISK);
    mocks.snapshot.mockRejectedValue(new Error("statfs"));
    expect((await service.write([], operation)).error?.message).toBe(
      STORAGE_MESSAGES.UNAVAILABLE,
    );
    expect(operation).not.toHaveBeenCalled();
  });
});

describe("StorageService.update", () => {
  it("verifies the current password before measuring and saves the full expected revision without the password", async () => {
    const result = await service.update("admin", INPUT);
    expect(mocks.password).toHaveBeenCalledExactlyOnceWith(
      "admin",
      INPUT.password,
    );
    expect(mocks.repository.update).toHaveBeenCalledExactlyOnceWith(SETTINGS);
    expect(result.data?.settings).toEqual({
      ...SETTINGS,
      revision: 1,
    });
    expect(mocks.password.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.snapshot.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it.each([
    CustomError.codes.INVALID,
    CustomError.codes.STORAGE,
    CustomError.codes.RETRY,
  ])("does not inspect or write after password failure %s", async (code) => {
    mocks.password.mockResolvedValue({
      error: CustomError.create({
        code,
        message: "failure",
      }),
    });
    expect((await service.update("admin", INPUT)).error?.code).toBe(
      code === CustomError.codes.INVALID
        ? CustomError.codes.WRONG_PASSWORD
        : code,
    );
    expect(mocks.snapshot).not.toHaveBeenCalled();
    expect(mocks.repository.update).not.toHaveBeenCalled();
  });

  it("rejects stale forms and a lost database CAS without reporting success", async () => {
    expect(
      (
        await service.update("admin", {
          ...INPUT,
          revision: 1,
        })
      ).error?.code,
    ).toBe(CustomError.codes.CONFLICT);
    expect(mocks.repository.update).not.toHaveBeenCalled();
    mocks.repository.update.mockResolvedValue(false);
    expect((await service.update("admin", INPUT)).error?.code).toBe(
      CustomError.codes.CONFLICT,
    );
  });

  it.each([
    {
      maxStorageBytes: 199,
    },
    {
      maxStorageBytes: 2_000_200,
      reserveBytes: 1,
    },
    {
      reserveBytes: 2_000_001,
    },
  ])("refuses impossible replacement %j", async (changes) => {
    const result = await service.update("admin", {
      ...INPUT,
      ...changes,
    });
    expect(result.error).toMatchObject({
      code: CustomError.codes.INVALID,
      data: {
        minStorageBytes: DISK.usedBytes,
      },
    });
    expect(mocks.repository.update).not.toHaveBeenCalled();
  });

  it("validates both new limits together and preserves a database exhaustion error", async () => {
    const settings = {
      ...SETTINGS,
      maxStorageBytes: 1_500_000,
      reserveBytes: 500_000,
    };
    expect(
      (
        await service.update("admin", {
          ...settings,
          password: "password",
        })
      ).data?.settings,
    ).toEqual({
      ...settings,
      revision: 1,
    });
    mocks.repository.update.mockRejectedValue({
      cause: {
        code: "53100",
      },
    });
    expect((await service.update("admin", INPUT)).error?.message).toBe(
      STORAGE_MESSAGES.DATABASE,
    );
  });
});
