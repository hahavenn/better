import type { UploadRecoveryEntry } from "~/types/uploadsRecovery.js";
import type createContext from "./__context.js";

import { UPLOAD_EXPIRATION_MS } from "~~/shared/constants/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import FileIdSchema from "~~/shared/schemas/files/_id.js";

import pauseIntent from "./__pauseIntent.js";
import read from "./__read.js";
import run from "./__run.js";

/**
 * Read complete, unexpired originals and discard unusable local directories.
 *
 * @param context - Account-owned cache context
 * @return Valid originals belonging only to this account, or an empty list
 */
export default async function (
  context: ReturnType<typeof createContext>,
): Promise<UploadRecoveryEntry[]> {
  const entries: UploadRecoveryEntry[] = [];
  try {
    const root = await context.directory;
    if (!root || context.closed) {
      return entries;
    }
    for await (const [id, handle] of root.entries()) {
      if (context.closed) {
        return [];
      }
      if (handle.kind !== "directory" || !FileIdSchema.safeParse(id).success) {
        continue;
      }
      await run(
        context,
        id,
        async () => {
          try {
            const directory = await root.getDirectoryHandle(id);
            const metadata = await read(directory);
            if (
              !metadata ||
              metadata.record.id !== id ||
              metadata.record.fileId !== null ||
              Date.parse(metadata.savedAt) + UPLOAD_EXPIRATION_MS < Date.now()
            ) {
              throw CustomError.create({
                code: CustomError.codes.INVALID,
                message: "Invalid browser upload recovery metadata",
              });
            }
            const original = await (
              await directory.getFileHandle("original")
            ).getFile();
            if (original.size !== metadata.record.size) {
              throw CustomError.create({
                code: CustomError.codes.INVALID,
                message: "Incomplete browser upload original",
              });
            }
            metadata.paused = pauseIntent(context, id) ?? metadata.paused;
            if (!context.closed) {
              context.records.set(id, metadata);
              context.position = Math.max(
                context.position,
                metadata.position + 1,
              );
              context.ready.add(id);
              entries.push({
                ...metadata,
                file: new File(
                  [
                    original,
                  ],
                  metadata.record.name,
                  {
                    type: metadata.record.mime,
                    lastModified: original.lastModified,
                  },
                ),
              });
            }
          } catch {
            pauseIntent(context, id, null);
            await root
              .removeEntry(id, {
                recursive: true,
              })
              .catch(() => undefined);
          }
        },
        true,
      );
    }
  } catch {
    // Cache access is optional; server records still support manual recovery.
  }
  return context.closed
    ? []
    : entries.sort(
        (left, right) =>
          left.record.createdAt.localeCompare(right.record.createdAt) ||
          left.position - right.position,
      );
}
