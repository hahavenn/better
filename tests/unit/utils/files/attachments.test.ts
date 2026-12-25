/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

import context from "~~/server/utils/files/attachments/__attachmentContext.js";
import storage from "~~/server/utils/files/attachments/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

const mocks = vi.hoisted(() => ({
  open: vi.fn(),
  mkdir: vi.fn(),
  rm: vi.fn(),
  readdir: vi.fn(),
  stat: vi.fn(),
  pipeline: vi.fn(),
  createWriteStream: vi.fn(),
}));
vi.mock("node:fs/promises", () => ({
  open: mocks.open,
  mkdir: mocks.mkdir,
  rm: mocks.rm,
  readdir: mocks.readdir,
  stat: mocks.stat,
}));
vi.mock("node:fs", () => ({
  createWriteStream: mocks.createWriteStream,
}));
vi.mock("~~/server/utils/files/capacity/__guard.js", () => ({
  default: () => "reserve-guard",
}));
vi.mock("node:stream/promises", () => ({
  pipeline: mocks.pipeline,
}));
vi.mock("~~/server/utils/files/__filesContext.js", () => ({
  default: {
    directory: "/private/files",
  },
}));
vi.mock("@tus/file-store", () => {
  throw new Error("One-shot attachments must not import the tus file store");
});
vi.mock("@tus/server", () => {
  throw new Error("One-shot attachments must not import the tus server");
});

const PARENT = "12345678-1234-4234-8234-123456789abc";
const ORIGINAL = "12345678-1234-4234-8234-123456789abd";
const DIRECTORY = `/private/files/errorReports/${PARENT}`;

beforeEach(() => {
  vi.resetAllMocks();
  context.active.clear();
  mocks.mkdir.mockResolvedValue(undefined);
  mocks.rm.mockResolvedValue(undefined);
  mocks.pipeline.mockResolvedValue(undefined);
  mocks.readdir.mockResolvedValue([
    {
      name: PARENT,
      isDirectory: () => true,
    },
  ]);
  mocks.stat.mockResolvedValue({
    mtimeMs: Date.now() - 120_000,
  });
});

describe("one-shot attachment storage", () => {
  it("publishes bytes before the callback and keeps active writes out of cleanup", async () => {
    const known = vi.fn().mockResolvedValue([]);
    const commit = vi.fn(async () => {
      expect(mocks.pipeline).toHaveBeenCalledTimes(1);
      expect(context.active.has(DIRECTORY)).toBe(true);
      await storage.collect("errorReports", known);
      expect(known).not.toHaveBeenCalled();
      expect(mocks.rm).not.toHaveBeenCalled();
      return "published";
    });
    expect(
      await storage.publish(
        "errorReports",
        PARENT,
        [
          {
            id: ORIGINAL,
            file: new File(
              [
                "x",
              ],
              "../../user.log",
            ),
          },
        ],
        commit,
      ),
    ).toBe("published");
    expect(mocks.createWriteStream).toHaveBeenCalledWith(
      `${DIRECTORY}/${ORIGINAL}`,
      {
        flags: "wx",
        mode: 0o600,
      },
    );
    expect(context.active.size).toBe(0);
  });
  it("waits for every write before rollback and never commits failed writes", async () => {
    const commit = vi.fn();
    const lastWrite = Promise.withResolvers<void>();
    mocks.pipeline
      .mockRejectedValueOnce(new Error("disk full"))
      .mockReturnValueOnce(lastWrite.promise);
    const result = storage.publish(
      "errorReports",
      PARENT,
      [
        {
          id: ORIGINAL,
          file: new File(
            [
              "x",
            ],
            "first",
          ),
        },
        {
          id: PARENT,
          file: new File(
            [
              "y",
            ],
            "last",
          ),
        },
      ],
      commit,
    );
    const rejected = expect(result).rejects.toThrow("disk full");
    await vi.waitFor(() => expect(mocks.pipeline).toHaveBeenCalledTimes(2));
    expect(mocks.rm).not.toHaveBeenCalled();
    lastWrite.resolve();
    await rejected;
    expect(commit).not.toHaveBeenCalled();
    expect(mocks.rm).toHaveBeenCalledWith(DIRECTORY, {
      recursive: true,
      force: true,
    });
    expect(context.active.size).toBe(0);
  });
  it("preserves the original write failure when compensation cannot remove bytes", async () => {
    mocks.pipeline.mockRejectedValueOnce(new Error("write failed"));
    mocks.rm.mockRejectedValueOnce(new Error("busy"));
    await expect(
      storage.publish(
        "errorReports",
        PARENT,
        [
          {
            id: ORIGINAL,
            file: new File([], "log"),
          },
        ],
        vi.fn(),
      ),
    ).rejects.toThrow("write failed");
    expect(context.active.size).toBe(0);
  });
  it("retains complete originals for reconciliation when the commit outcome is unknown", async () => {
    mocks.rm.mockRejectedValue(new Error("busy"));
    await expect(
      storage.publish("errorReports", PARENT, [], () =>
        Promise.reject(new Error("database failure")),
      ),
    ).rejects.toThrow("database failure");
    expect(mocks.rm).not.toHaveBeenCalled();
  });
  it("never deletes an existing directory after an exclusive creation conflict", async () => {
    mocks.mkdir
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("exists"));
    await expect(
      storage.publish("errorReports", PARENT, [], vi.fn()),
    ).rejects.toThrow("exists");
    expect(mocks.rm).not.toHaveBeenCalled();
  });
  it("rejects path traversal and invalid file identifiers", async () => {
    const invalidStorageIdentifier = expect.objectContaining({
      code: CustomError.codes.INVALID,
      message: "Invalid attachment storage identifier",
    });
    expect(() => context.path("../public", PARENT)).toThrowError(
      invalidStorageIdentifier,
    );
    expect(() => context.path("errorReports", "../x")).toThrowError(
      invalidStorageIdentifier,
    );
    await expect(
      storage.publish(
        "errorReports",
        PARENT,
        [
          {
            id: "../x",
            file: new File([], "a"),
          },
        ],
        vi.fn(),
      ),
    ).rejects.toEqual({
      code: CustomError.codes.INVALID,
      message: "Invalid attachment identifier",
    });
    expect(mocks.mkdir).not.toHaveBeenCalled();
    expect(context.active.size).toBe(0);
  });
  it("retains live directories and removes only stale abandoned directories", async () => {
    await storage.collect("errorReports", async () => [
      PARENT,
    ]);
    expect(mocks.rm).not.toHaveBeenCalled();
    await storage.collect("errorReports", async () => []);
    expect(mocks.rm).toHaveBeenCalledWith(DIRECTORY, {
      recursive: true,
      force: true,
    });
    mocks.rm.mockClear();
    mocks.stat.mockResolvedValue({
      mtimeMs: Date.now(),
    });
    await storage.collect("errorReports", async () => []);
    expect(mocks.rm).not.toHaveBeenCalled();
  });
  it("preserves originals on failed database lookup and handles an absent namespace", async () => {
    await expect(
      storage.collect("errorReports", () =>
        Promise.reject(new Error("database unavailable")),
      ),
    ).rejects.toThrow("database unavailable");
    expect(mocks.rm).not.toHaveBeenCalled();
    mocks.readdir.mockRejectedValue(
      Object.assign(new Error("missing"), {
        code: "ENOENT",
      }),
    );
    await expect(
      storage.collect("errorReports", vi.fn()),
    ).resolves.toBeUndefined();
    mocks.readdir.mockRejectedValue(new Error("denied"));
    await expect(storage.collect("errorReports", vi.fn())).rejects.toThrow(
      "denied",
    );
  });
  it("checks active ownership again after the asynchronous liveness lookup", async () => {
    await storage.collect("errorReports", () => {
      context.active.add(DIRECTORY);
      return Promise.resolve([]);
    });
    expect(mocks.rm).not.toHaveBeenCalled();
  });
  it("returns a correctly sized private handle and releases failed inspections", async () => {
    const close = vi.fn();
    const info = vi.fn().mockResolvedValue({
      isFile: () => true,
      size: 3,
    });
    const handle = {
      stat: info,
      close,
    };
    mocks.open.mockResolvedValue(handle);
    await expect(
      storage.open("errorReports", PARENT, ORIGINAL, 3),
    ).resolves.toBe(handle);
    expect(close).not.toHaveBeenCalled();
    await expect(
      storage.open("errorReports", PARENT, ORIGINAL, 4),
    ).rejects.toHaveProperty("code", CustomError.codes.NOT_FOUND);
    expect(close).toHaveBeenCalledOnce();
    info.mockRejectedValue(new Error("disk"));
    await expect(
      storage.open("errorReports", PARENT, ORIGINAL, 3),
    ).rejects.toThrow("disk");
    expect(close).toHaveBeenCalledTimes(2);
  });
});

it("reclaims only the selected private directory after deletion", async () => {
  await storage.remove("errorReports", PARENT);
  expect(mocks.rm).toHaveBeenCalledWith(DIRECTORY, {
    recursive: true,
    force: true,
  });
});
