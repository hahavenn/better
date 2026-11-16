import { readdir, rm, stat } from "node:fs/promises";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import context from "./__attachmentContext.js";

/**
 * Remove stale attachment directories with no live parent metadata.
 *
 * @param namespace - Private server-owned namespace
 * @param known - Resolve live parent UUIDs; reject on lookup failures
 * @return Completion after all eligible removals
 */
export default async function (
  namespace: string,
  known: (ids: string[]) => Promise<string[]>,
): Promise<void> {
  const entries = await readdir(context.path(namespace), {
    withFileTypes: true,
  }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  });
  const directories = entries.filter(
    (entry) => entry.isDirectory() && UUID_V4_REGEX.test(entry.name),
  );
  const candidates = await Promise.all(
    directories.map(async (entry) => {
      const path = context.path(namespace, entry.name);
      const info = await stat(path);
      return !context.active.has(path) && info.mtimeMs < Date.now() - 60_000
        ? entry.name
        : null;
    }),
  );
  const ids = candidates.filter((id) => id !== null);
  if (ids.length === 0) {
    return;
  }
  const live = new Set(await known(ids));
  await Promise.all(
    ids
      .filter((id) => !live.has(id))
      .map(async (id) => {
        const path = context.path(namespace, id);
        if (!context.active.has(path)) {
          await rm(path, {
            recursive: true,
            force: true,
          });
        }
      }),
  );
}
