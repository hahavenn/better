import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  configurations: [] as {
    directory: string;
  }[],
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
  MemoryLocker: class {},
}));

beforeEach(() => {
  vi.resetModules();
  mocks.configurations.length = 0;
  vi.stubEnv("BETTER_FILES_DIRECTORY", undefined);
});
afterEach(() => vi.unstubAllEnvs());

describe("private file storage configuration", () => {
  it.each([
    [
      "development",
      "dev",
    ],
    [
      "test",
      "test",
    ],
    [
      "production",
      "prod",
    ],
  ])("isolates %s originals in %s", async (environment, directory) => {
    vi.stubEnv("NODE_ENV", environment);
    const context = (await import("~~/server/utils/files/storage/__context.js"))
      .default;
    expect(context.directory).toBe(resolve("storage", directory, "files"));
    expect(mocks.configurations).toEqual([
      {
        directory: context.directory,
      },
    ]);
  });

  it("uses the explicitly configured private volume", async () => {
    vi.stubEnv("BETTER_FILES_DIRECTORY", "/private/better-test-originals");
    expect(
      (await import("~~/server/utils/files/storage/__context.js")).default
        .directory,
    ).toBe("/private/better-test-originals");
  });
});
