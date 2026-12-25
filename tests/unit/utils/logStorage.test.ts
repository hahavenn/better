/**
 * Daily rotation, retention and bounded writes using only mocked files.
 *
 * @module-tag admin
 */
import { join } from "node:path";
import { beforeEach, expect, it, vi } from "vitest";

import context from "~~/server/utils/logger/logStorage/__logContext.js";
import storage from "~~/server/utils/logger/logStorage/index.js";

const fs = vi.hoisted(() => ({
  mkdir: vi.fn(),
  lstat: vi.fn(),
  readdir: vi.fn(),
  appendFile: vi.fn(),
  unlink: vi.fn(),
  open: vi.fn(),
  link: vi.fn(),
}));
vi.mock("node:fs/promises", () => fs);
const day = "2026-12-25";
const time = Date.parse(day);
const directory = join(context.directory, "general");
const path = join(directory, `${day}.log`);
const entry = (name: string) => ({
  name,
  isFile: () => true,
});
const info = (size: number, mtime = new Date()) => ({
  size,
  mtime,
  isFile: () => true,
  isDirectory: () => true,
});
beforeEach(() => {
  vi.resetAllMocks();
  fs.lstat.mockImplementation(async (name) =>
    info(name === path ? context.fileLimit : 0),
  );
  fs.readdir.mockImplementation(async (name) =>
    name === directory
      ? [
          entry(`${day}.log`),
          entry("other"),
        ]
      : [],
  );
});
it("rotates a full UTC day without replacing the original", async () => {
  await storage.append("general", "{}\n", time);
  expect(fs.appendFile).toHaveBeenCalledWith(
    join(directory, `${day}.1.log`),
    "{}\n",
    expect.objectContaining({
      mode: 0o600,
    }),
  );
});
it("expires inactive files and evicts oldest files to make room across categories", async () => {
  const old = "2026-11-01.log";
  fs.readdir.mockImplementation(async (name) =>
    name === directory
      ? [
          entry(`${day}.log`),
          entry(old),
        ]
      : [],
  );
  fs.lstat.mockImplementation(async (name) =>
    name.endsWith(old) ? info(1, new Date(0)) : info(10_000_000),
  );
  expect(await storage.maintain()).toHaveLength(1);
  expect(fs.unlink).toHaveBeenCalledWith(join(directory, old));
  expect(await storage.maintain(190_000_001)).toHaveLength(0);
  expect(fs.unlink).toHaveBeenCalledWith(path);
});
it("adopts legacy files without overwriting an existing daily file", async () => {
  fs.readdir.mockImplementation(async (name) =>
    name === context.directory
      ? [
          entry("all.logs"),
        ]
      : name === directory
        ? [
            entry(`${day}.log`),
          ]
        : [],
  );
  fs.lstat.mockResolvedValue(info(2, new Date(time)));
  await storage.migrate();
  expect(fs.link).toHaveBeenCalledWith(
    join(context.directory, "all.logs"),
    join(directory, `${day}.1.log`),
  );
  expect(fs.unlink).toHaveBeenCalledWith(join(context.directory, "all.logs"));
});
it("closes invalid handles, rejects traversal and recovers after a failed operation", async () => {
  const close = vi.fn();
  fs.open.mockResolvedValue({
    stat: async () => ({
      isFile: () => false,
    }),
    close,
  });
  await expect(
    storage.openLog({
      category: "general",
      file: `${day}.log`,
    }),
  ).rejects.toBeDefined();
  expect(close).toHaveBeenCalledOnce();
  await expect(
    storage.serialize(() =>
      storage.remove({
        category: "general",
        name: "../other",
      }),
    ),
  ).rejects.toBeDefined();
  expect(fs.unlink).not.toHaveBeenCalled();
  await storage.serialize(() =>
    storage.remove({
      category: "general",
      name: `${day}.log`,
    }),
  );
  expect(fs.unlink).toHaveBeenCalledWith(path);
});
it("replaces oversized records and releases the pending byte count", async () => {
  storage.destination("database").write("a".repeat(context.fileLimit + 1));
  await context.pending;
  await vi.waitFor(() => expect(context.queuedBytes).toBe(0));
  expect(fs.appendFile.mock.calls[0]?.[1]).toContain("Oversized error omitted");
});
