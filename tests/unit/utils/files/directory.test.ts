/**
 * Tests for files.
 *
 * @module-tag files
 */
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("BETTER_FILES_DIRECTORY", undefined);
});
afterEach(() => vi.unstubAllEnvs());

describe("shared private file directory", () => {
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
    [
      "staging",
      "dev",
    ],
    [
      undefined,
      "dev",
    ],
  ] as const)(
    "selects %s defaults under storage/%s/files",
    async (environment, name) => {
      vi.stubEnv("NODE_ENV", environment);
      const directory = (await import("~~/server/utils/files/index.js")).default
        .directory;
      expect(directory).toBe(resolve("storage", name, "files"));
    },
  );
  it.each([
    "/private/better-originals",
    "storage/custom/files",
  ])("resolves the configured volume %s", async (configured) => {
    vi.stubEnv("BETTER_FILES_DIRECTORY", configured);
    const directory = (await import("~~/server/utils/files/index.js")).default
      .directory;
    expect(directory).toBe(resolve(configured));
  });
  it("keeps one resolved root for the module lifetime", async () => {
    vi.stubEnv("BETTER_FILES_DIRECTORY", "/private/first-volume");
    const first = (await import("~~/server/utils/files/index.js")).default
      .directory;
    vi.stubEnv("BETTER_FILES_DIRECTORY", "/private/next-volume");
    const second = (await import("~~/server/utils/files/index.js")).default
      .directory;
    expect(first).toBe("/private/first-volume");
    expect(second).toBe(first);
  });
});
