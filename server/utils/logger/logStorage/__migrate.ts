import { link, lstat, readdir, unlink } from "node:fs/promises";
import { join } from "node:path";

import inventory from "./__inventory.js";
import logContext from "./__logContext.js";
import logPath from "./__logPath.js";

const LEGACY_NAME = /^(all|database|dev)(?:-\d{13}-[a-f0-9-]{36})?\.logs$/;

/**
 * Adopt legacy JSON Lines files without reading or replacing their contents.
 *
 * @description
 * Legacy files can span several days. Use their last modification day in UTC
 * and reserve a distinct part for each. Linking before unlinking prevents a
 * concurrent destination from being replaced. Run inside the storage queue.
 * @return Completion after moving the recognized regular files
 */
export default async function () {
  const existing = await inventory();
  const names = new Set(
    existing.map((file) => `${file.category}/${file.name}`),
  );
  const entries = await readdir(logContext.directory, {
    withFileTypes: true,
  });
  const legacy = await Promise.all(
    entries
      .filter((entry) => entry.isFile() && LEGACY_NAME.test(entry.name))
      .map(async (entry) => {
        const path = join(logContext.directory, entry.name);
        const info = await lstat(path);
        return {
          path,
          info,
          category: entry.name.startsWith("database")
            ? ("database" as const)
            : entry.name.startsWith("dev")
              ? ("dev" as const)
              : ("general" as const),
        };
      }),
  );
  const tasks = legacy
    .sort((a, b) => a.info.mtimeMs - b.info.mtimeMs)
    .map(async ({ path, info, category }) => {
      if (!info.isFile()) {
        return;
      }
      const day = info.mtime.toISOString().slice(0, 10);
      let name = `${day}.log`;
      let part = 0;
      while (names.has(`${category}/${name}`)) {
        part += 1;
        name = `${day}.${part}.log`;
      }
      names.add(`${category}/${name}`);
      await link(path, await logPath(category, name));
      await unlink(path);
    });
  const results = await Promise.allSettled(tasks);
  const failure = results.find((result) => result.status === "rejected");
  if (failure) {
    throw failure.reason;
  }
}
