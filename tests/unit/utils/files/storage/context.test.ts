/**
 * Tests for files.
 *
 * @module-tag files
 */
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  configurations: [] as {
    directory: string;
  }[],
  createLocker: vi.fn(),
}));
vi.mock("@tus/file-store", () => ({
  FileStore: class {
    constructor(options: {
      directory: string;
    }) {
      mocks.configurations.push(options);
    }
  },
}));
vi.mock("@tus/server", () => ({
  MemoryLocker: class {
    constructor() {
      mocks.createLocker();
    }
  },
}));
vi.mock("~~/server/utils/files/__filesContext.js", () => ({
  default: {
    directory: "/private/shared-originals",
  },
}));

beforeEach(() => {
  vi.resetModules();
  mocks.configurations.length = 0;
  mocks.createLocker.mockClear();
});

describe("resumable storage context", () => {
  it("uses the shared private root and initializes tus dependencies only once", async () => {
    const first = (await import("~~/server/utils/files/storage/__context.js"))
      .default;
    const second = (await import("~~/server/utils/files/storage/__context.js"))
      .default;
    expect(first.directory).toBe("/private/shared-originals");
    expect(mocks.configurations).toEqual([
      {
        directory: first.directory,
      },
    ]);
    expect(mocks.createLocker).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);
    expect(second.store).toBe(first.store);
    expect(second.locker).toBe(first.locker);
  });
});
