import { beforeEach, describe, expect, it, vi } from "vitest";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

const mocks = vi.hoisted(() => ({
  append: vi.fn(),
  exists: vi.fn(),
  list: vi.fn(),
  read: vi.fn(),
  remove: vi.fn(),
  run: vi.fn(),
}));
vi.mock("node:child_process", () => ({
  execFileSync: mocks.run,
}));
vi.mock("node:fs", () => ({
  appendFileSync: mocks.append,
  existsSync: mocks.exists,
  readdirSync: mocks.list,
  readFileSync: mocks.read,
  rmSync: mocks.remove,
}));

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  mocks.exists.mockReturnValue(false);
});

describe("initial migration regeneration", () => {
  it("delegates schema generation and appends the fixed system-group seed", {
    tags: [
      "admin",
    ],
  }, async () => {
    await import("~~/scripts/dev/regenerateInitialMigration.js");
    expect(mocks.run).toHaveBeenCalledExactlyOnceWith(
      expect.any(String),
      [
        expect.stringContaining("drizzle-kit/bin.cjs"),
        "generate",
        "--config=drizzle-dev.config.ts",
        "--name=init",
      ],
      expect.objectContaining({
        stdio: "inherit",
      }),
    );
    expect(mocks.append).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining("0000_init.sql"),
      expect.stringContaining(USER_GROUP_IDS.ADMIN),
    );
    expect(mocks.read).not.toHaveBeenCalled();
    expect(mocks.remove).not.toHaveBeenCalled();
  });

  it("refuses unexpected migration history before removing files or invoking Drizzle", async () => {
    mocks.exists.mockReturnValue(true);
    mocks.list.mockReturnValue([
      {
        name: "0001_published.sql",
        isDirectory: () => false,
      },
    ]);
    await expect(
      import("~~/scripts/dev/regenerateInitialMigration.js"),
    ).rejects.toThrow("Refusing to replace drizzle/");
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(mocks.run).not.toHaveBeenCalled();
    expect(mocks.append).not.toHaveBeenCalled();
  });
});
