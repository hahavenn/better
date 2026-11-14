import type { DbFile } from "~~/server/types/files.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import __consumerAdapterMap from "./__consumers/_.js";

/**
 * Read an original after ownership and live-reference checks.
 *
 * @description
 * Independent originals use owner access. Managed originals additionally
 * require an owned feature reference before streaming or downloading.
 *
 * @param userId - Authenticated owner
 * @param id - File or upload resource UUID
 *
 * @return Original metadata or an access/repository error
 */
export default async function (
  userId: string,
  id: string,
): Promise<
  | {
      data: DbFile;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const result = await FilesRepository.getFile(id, userId);
  if (result.error) {
    return {
      error: result.error,
    };
  }
  const row = result.data;
  if (!row) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "File not found",
      }),
    };
  }
  if (row.consumer !== null) {
    const adapter = __consumerAdapterMap.get(row.consumer);
    if (!adapter) {
      return {
        error: CustomError.create({
          code: CustomError.codes.RETRY,
          message: "File consumer unavailable",
        }),
      };
    }
    const reference = await adapter.hasFileReference(userId, id);
    if (reference.error) {
      return {
        error: reference.error,
      };
    }
    if (!reference.data) {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "File not found",
        }),
      };
    }
  }
  return {
    data: row.file,
  };
}
