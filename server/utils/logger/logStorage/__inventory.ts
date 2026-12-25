import { lstat, readdir } from "node:fs/promises";
import { join } from "node:path";

import type { LogFile } from "~~/shared/apiResponses/admin/diagnostics.js";

import { LOG_CATEGORIES, LOG_NAME_PATTERN } from "~~/shared/constants/admin.js";

import categoryDirectory from "./__categoryDirectory.js";

/**
 * Enumerate managed files without opening any of their contents.
 *
 * @return Metadata for regular files, most recently modified first
 */
export default async function (): Promise<LogFile[]> {
  const groups = await Promise.all(
    LOG_CATEGORIES.map(async (category) => {
      const directory = await categoryDirectory(category);
      const entries = await readdir(directory, {
        withFileTypes: true,
      });
      const files = await Promise.all(
        entries
          .filter(
            (entry) => entry.isFile() && LOG_NAME_PATTERN.test(entry.name),
          )
          .map(async ({ name }) => {
            const info = await lstat(join(directory, name));
            return info.isFile()
              ? {
                  category,
                  name,
                  size: info.size,
                  modifiedAt: info.mtime.toISOString(),
                }
              : null;
          }),
      );
      return files.filter((file) => file !== null);
    }),
  );
  return groups
    .flat()
    .sort(
      (left, right) =>
        right.modifiedAt.localeCompare(left.modifiedAt) ||
        right.name.localeCompare(left.name),
    );
}
