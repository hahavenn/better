import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import FilesUtils from "~~/server/utils/files/index.js";
import storage from "~~/server/utils/files/storage/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import __consumerAdapterMap from "./__consumers/_.js";
import __getUpload from "./__getUpload.js";

/**
 * Verify and publish an original exactly once.
 *
 * @description
 * Complete bytes must match the bound source fingerprint. Original publication
 * and optional consumer attachment commit atomically; retries return the stored
 * file ID.
 *
 * @param userId - Authenticated owner
 * @param id - File or upload resource UUID
 *
 * @return Stable original identifier or a verification/access/repository error
 */
export default async function (
  userId: string,
  id: string,
): Promise<
  | {
      data: {
        fileId: string;
      };
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  return await storage.exclusive(id, async () => {
    const result = await __getUpload(userId, id);
    if (result.error) {
      return {
        error: result.error,
      };
    }
    const row = result.data;
    if (!row.fileId) {
      const info = await storage.store.getUpload(id).catch(() => null);
      if (!info || info.offset !== row.size || !row.fingerprint) {
        return {
          error: CustomError.create({
            code: CustomError.codes.CONFLICT,
            message: "File upload is incomplete",
          }),
        };
      }
      const actual = await FilesUtils.fingerprint(storage.path(id));
      if (actual !== row.fingerprint) {
        return {
          error: CustomError.create({
            code: CustomError.codes.CONFLICT,
            message: "File content verification failed",
          }),
        };
      }
    }
    const adapter =
      row.consumer === null
        ? undefined
        : __consumerAdapterMap.get(row.consumer);
    if (row.consumer !== null && !adapter) {
      return {
        error: CustomError.create({
          code: CustomError.codes.RETRY,
          message: "File consumer unavailable",
        }),
      };
    }
    return await FilesRepository.finish(
      id,
      userId,
      adapter?.runFinishTransaction,
    );
  });
}
