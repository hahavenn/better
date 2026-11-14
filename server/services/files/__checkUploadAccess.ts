import type { DbFileUpload } from "~~/server/types/files.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import __consumerAdapterMap from "./__consumers/_.js";

/**
 * Check the live feature destination of an owned upload.
 *
 * @description
 * Independent uploads need no feature lookup. Managed resources require their
 * registered adapter and a currently accessible destination.
 *
 * @param row - Owned reservation to check
 *
 * @return Access confirmation or an unavailable/missing destination error
 */
export default async function (row: DbFileUpload): Promise<
  | {
      data: null;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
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
    const result = await adapter.getAccessibleUploadIds(row.userId, [
      row.id,
    ]);
    if (result.error) {
      return {
        error: result.error,
      };
    }
    if (!result.data.includes(row.id)) {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "Upload not found",
        }),
      };
    }
  }
  return {
    data: null,
  };
}
