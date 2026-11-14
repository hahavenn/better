import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import storage from "~~/server/utils/files/storage/index.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import __consumerAdapterMap from "./__consumers/_.js";

/**
 * Collect expired uploads and reconcile unreferenced disk resources.
 *
 * @description
 * Unknown consumers retain managed resources. Disk candidates are checked again
 * under the tus lock before removal; failed disk removals remain retryable.
 *
 * @return Completion confirmation or a repository error for the background
 * caller
 */
export default async function (): Promise<
  | {
      data: null;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const collected = await FilesRepository.collect(
    async (tx, consumer, kind, ids) => {
      const adapter = __consumerAdapterMap.get(consumer);
      if (!adapter) {
        return null;
      }
      return await (kind === "files"
        ? adapter.getReferencedFiles(tx, ids)
        : adapter.getReferencedUploads(tx, ids));
    },
  );
  if (collected.error) {
    return {
      error: collected.error,
    };
  }
  const disk = await storage.stale();
  const known = await FilesRepository.known(disk);
  if (known.error) {
    return {
      error: known.error,
    };
  }
  const knownIds = new Set(known.data);
  const garbage = new Set([
    ...collected.data,
    ...disk.filter((id) => !knownIds.has(id)),
  ]);
  const removals = await Promise.all(
    [
      ...garbage,
    ].map((id) =>
      storage.exclusive(id, async () => {
        const live = await FilesRepository.known([
          id,
        ]);
        if (live.error) {
          return {
            error: live.error,
          };
        }
        if (live.data.length === 0) {
          await storage.remove(id).catch(() => undefined);
        }
        return {
          data: null,
        };
      }),
    ),
  );
  for (const removal of removals) {
    if (removal.error) {
      return {
        error: removal.error,
      };
    }
  }
  return {
    data: null,
  };
}
