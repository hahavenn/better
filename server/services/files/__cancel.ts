import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import storage from "~~/server/utils/files/storage/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import __checkUploadAccess from "./__checkUploadAccess.js";

/**
 * Cancel an unfinished upload without removing a published original.
 *
 * @description
 * Expired reservations may still be cancelled. Disk deletion follows a matching
 * reservation under the tus lock; failed removals are retried by
 * reconciliation.
 *
 * @param userId - Authenticated owner
 * @param id - File or upload resource UUID
 *
 * @return Confirmation or an access/repository error
 */
export default async function (
  userId: string,
  id: string,
): Promise<
  | {
      data: null;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  return await storage.exclusive(id, async () => {
    const result = await FilesRepository.list(userId, id);
    if (result.error) {
      return {
        error: result.error,
      };
    }
    const [row] = result.data;
    if (!row) {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "Upload not found",
        }),
      };
    }
    const access = await __checkUploadAccess(row);
    if (access.error) {
      return {
        error: access.error,
      };
    }
    const info = await storage.store.getUpload(id).catch(() => null);
    const cancelled = await FilesRepository.cancel(id, userId);
    if (cancelled.error) {
      return {
        error: cancelled.error,
      };
    }
    if (
      cancelled.data.length > 0 &&
      (!info ||
        (info.metadata?.["owner"] === userId &&
          info.metadata["reservation"] === row.createdAt))
    ) {
      await storage.remove(id).catch(() => undefined);
    }
    return {
      data: null,
    };
  });
}
