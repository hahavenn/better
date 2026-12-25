/**
 * Administrative log snapshot and cleanup behavior.
 *
 * @module-tag admin
 */
import { beforeEach, expect, it, vi } from "vitest";

import CustomError from "~~/shared/helpers/error/customError.js";

import service from "~~/server/services/logManagement/index.js";

const mocks = vi.hoisted(() => ({
  inventory: vi.fn(),
  remove: vi.fn(),
  openLog: vi.fn(),
  logger: vi.fn(),
}));
vi.mock("#imports", () => ({
  logger: mocks.logger,
}));
vi.mock("~~/server/utils/logger/logStorage/index.js", () => ({
  default: {
    ...mocks,
    serialize: (run: () => Promise<unknown>) => run(),
  },
}));
const input = {
  category: "dev" as const,
  file: "2026-12-25.log",
};
const file = {
  name: input.file,
  category: input.category,
};
beforeEach(() => vi.resetAllMocks());

it("lists metadata without opening files", async () => {
  mocks.inventory.mockResolvedValue([
    file,
  ]);
  expect(await service.list()).toEqual({
    data: {
      files: [
        file,
      ],
    },
  });
  expect(mocks.openLog).not.toHaveBeenCalled();
});
it("keeps malformed lines and all entries beyond a page in reverse order", async () => {
  const lines = [
    "broken",
    ...Array.from(
      {
        length: 100,
      },
      (_, time) =>
        JSON.stringify({
          time,
          msg: String(time),
        }),
    ),
  ];
  const handle = {
    readLines: vi.fn(() => lines),
    close: vi.fn(),
  };
  mocks.openLog.mockResolvedValue({
    handle,
    size: 2000,
  });
  const result = await service.read(input);
  expect(handle.readLines).toHaveBeenCalledWith({
    end: 1999,
    autoClose: false,
  });
  expect(result.data?.items).toHaveLength(101);
  expect(result.data?.items[0]?.message).toBe("99");
  expect(result.data?.items.at(-1)).toEqual({
    message: "broken",
    details: "broken",
    time: null,
  });
  expect(handle.close).toHaveBeenCalledOnce();
});
it("releases failed reads and keeps internal errors private", async () => {
  const handle = {
    readLines: vi.fn(() => {
      throw new Error("secret path");
    }),
    close: vi.fn(),
  };
  mocks.openLog.mockResolvedValue({
    handle,
    size: 5,
  });
  const result = await service.read(input);
  expect(result.error?.code).toBe(CustomError.codes.FATAL);
  expect(result.error?.message).not.toContain("secret");
  expect(handle.close).toHaveBeenCalledOnce();
});
it("bounds the download by the original size", async () => {
  const handle = {
    createReadStream: vi.fn(() => "stream"),
  };
  mocks.openLog.mockResolvedValue({
    handle,
    size: 5,
  });
  expect(await service.download(input)).toEqual({
    data: {
      name: "dev-2026-12-25.log",
      stream: "stream",
    },
  });
  expect(handle.createReadStream).toHaveBeenCalledWith({
    end: 4,
  });
});
it("reports partial failures only inside the selected category", async () => {
  mocks.inventory.mockResolvedValue([
    file,
    {
      ...file,
      name: "2026-12-24.log",
    },
    {
      ...file,
      category: "general",
    },
  ]);
  mocks.remove.mockRejectedValueOnce(new Error("Cannot remove file"));
  expect(
    await service.clear({
      category: "dev",
      file: null,
    }),
  ).toEqual({
    data: {
      removed: 1,
      failed: 1,
    },
  });
  expect(mocks.remove).toHaveBeenCalledTimes(2);
});
