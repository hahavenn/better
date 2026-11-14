import { mkdir, open, rm } from "node:fs/promises";
import { join } from "node:path";
import { Upload } from "@tus/server";

import __context from "./__context.js";

/**
 * Initialize disk state for an authenticated upload reservation.
 *
 * @description
 * Exclusive creation preserves existing bytes. If metadata initialization
 * fails, remove the new bytes and any partial metadata before rethrowing.
 *
 * @param id - Reserved resource UUID
 * @param size - Declared byte length
 * @param metadata - Server-owned reservation and owner identity
 *
 * @return Completion after original and metadata initialization
 */
export default async function (
  id: string,
  size: number,
  metadata: Record<string, string>,
): Promise<void> {
  await mkdir(__context.directory, {
    recursive: true,
  });
  // Never truncate an existing original after a partial failure.
  const handle = await open(join(__context.directory, id), "wx", 0o600);
  await handle.close();
  try {
    await __context.store.configstore.set(
      id,
      new Upload({
        id,
        size,
        offset: 0,
        metadata,
      }),
    );
  } catch (error) {
    await Promise.all([
      rm(join(__context.directory, id), {
        force: true,
      }),
      __context.store.configstore.delete(id),
    ]).catch(() => undefined);
    throw error;
  }
}
