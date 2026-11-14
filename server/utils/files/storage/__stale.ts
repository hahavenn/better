import { mkdir, readdir, stat } from "node:fs/promises";
import { join } from "node:path";

import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

import __context from "./__context.js";

/**
 * Find stale disk resources for reconciliation after cascade deletions.
 *
 * @description
 * Inspect original and metadata files, keeping one entry per resource UUID.
 * The caller checks database references and locks each candidate before
 * removal.
 *
 * @return Resource UUIDs older than one minute
 */
export default async function (): Promise<string[]> {
  await mkdir(__context.directory, {
    recursive: true,
  });
  const names = [
    ...new Set(
      (await readdir(__context.directory))
        .map((name) => (name.endsWith(".json") ? name.slice(0, -5) : name))
        .filter((name) => UUID_V4_REGEX.test(name)),
    ),
  ];
  const rows = await Promise.all(
    names.map(async (id) => {
      const original = await stat(join(__context.directory, id)).catch(
        () => null,
      );
      const metadata =
        original ??
        (await stat(join(__context.directory, `${id}.json`)).catch(() => null));
      return {
        id,
        modified: metadata?.mtimeMs ?? Date.now(),
      };
    }),
  );
  return rows
    .filter((row) => row.modified < Date.now() - 60_000)
    .map((row) => row.id);
}
