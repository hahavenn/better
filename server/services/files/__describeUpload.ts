import type { DbFileUpload } from "~~/server/types/files.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { FileUpload } from "~~/shared/types/files.js";

import storage from "~~/server/utils/files/storage/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Build a public upload from its reservation and tus state.
 *
 * @description
 * Disk owner and reservation metadata must match the database. Public results
 * include the accepted offset and omit internal owner/consumer routing.
 *
 * @param row - Owned reservation to describe
 *
 * @return Public upload or a resource-identity conflict
 */
export default async function (row: DbFileUpload): Promise<
  | {
      data: FileUpload;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const info = await storage.store.getUpload(row.id).catch(() => null);
  if (
    info &&
    (info.metadata?.["owner"] !== row.userId ||
      info.metadata?.["reservation"] !== row.createdAt)
  ) {
    return {
      error: CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "Upload resource does not match its reservation",
      }),
    };
  }
  const { userId: _userId, consumer: _consumer, ...upload } = row;
  return {
    data: {
      ...upload,
      offset: info?.offset ?? 0,
    },
  };
}
