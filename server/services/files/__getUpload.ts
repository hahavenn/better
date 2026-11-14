import type { DbFileUpload } from "~~/server/types/files.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import { UPLOAD_EXPIRATION_MS } from "~~/shared/constants/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import __checkUploadAccess from "./__checkUploadAccess.js";

/**
 * Load an owned reservation and enforce access and expiry.
 *
 * @description
 * Published resources retain their idempotent completion result. Only
 * unfinished reservations expire after seven days without activity.
 *
 * @param userId - Authenticated owner
 * @param id - File or upload resource UUID
 *
 * @return Accessible reservation or a repository/access/expiry error
 */
export default async function (
  userId: string,
  id: string,
): Promise<
  | {
      data: DbFileUpload;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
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
  if (
    !row.fileId &&
    Date.parse(row.updatedAt) + UPLOAD_EXPIRATION_MS < Date.now()
  ) {
    return {
      error: CustomError.create({
        code: CustomError.codes.EXPIRED,
        message: "Upload expired",
      }),
    };
  }
  return {
    data: row,
  };
}
