import { lstat, mkdir, opendir, statfs } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

import context from "~~/server/utils/files/__filesContext.js";

/**
 * Measure private bytes and the actual filesystem available to this process.
 *
 * @description
 * Counts orphan and temporary bytes until physically removed. Symlinks are
 * rejected instead of following paths outside the private root. No scan result
 * survives an operation. A concurrently removed entry is harmless.
 *
 * @return Filesystem statistics and top-level resource byte lengths
 */
export default async function () {
  await mkdir(context.directory, {
    recursive: true,
    mode: 0o700,
  });
  const directory = await opendir(context.directory, {
    recursive: true,
  });
  const sizes = new Map<string, number>();
  let usedBytes = 0;
  const entries = Readable.from(directory).map(
    async (entry) => {
      if (entry.isSymbolicLink()) {
        throw new Error("Unsupported storage symlink");
      }
      if (!entry.isFile()) {
        return;
      }
      const path = join(entry.parentPath, entry.name);
      const info = await lstat(path).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") {
          return;
        }
        throw error;
      });
      if (!info) {
        return;
      }
      if (!info.isFile()) {
        throw new Error("Storage entry changed during inspection");
      }
      return {
        size: info.size,
        name: entry.name,
        parentPath: entry.parentPath,
      };
    },
    {
      concurrency: 16,
    },
  );
  for await (const entry of entries) {
    if (!entry) {
      continue;
    }
    usedBytes += entry.size;
    if (entry.parentPath === context.directory) {
      sizes.set(entry.name, entry.size);
    }
  }
  if (!Number.isSafeInteger(usedBytes)) {
    throw new Error("Storage size exceeds supported precision");
  }
  const disk = await statfs(context.directory, {
    bigint: true,
  });
  return {
    usedBytes,
    sizes,
    diskFreeBytes: Number(
      disk.bavail * disk.bsize > BigInt(Number.MAX_SAFE_INTEGER)
        ? BigInt(Number.MAX_SAFE_INTEGER)
        : disk.bavail * disk.bsize,
    ),
    diskTotalBytes: Number(
      disk.blocks * disk.bsize > BigInt(Number.MAX_SAFE_INTEGER)
        ? BigInt(Number.MAX_SAFE_INTEGER)
        : disk.blocks * disk.bsize,
    ),
  };
}
