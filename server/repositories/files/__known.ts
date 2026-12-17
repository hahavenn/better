import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Resolve database-backed disk IDs after cascade deletion or partial cleanup.
 *
 * @param ids - Disk resource UUIDs
 *
 * @return Identifiers still owned by an original or upload record
 */
export default async function (ids: string[]): RepositoryResult<string[]> {
  try {
    const result = await withDbRetry(async () => {
      if (ids.length === 0) {
        return [];
      }
      const [files, uploads] = await Promise.all([
        db
          .select({
            id: filesTable.id,
          })
          .from(filesTable)
          .where(inArray(filesTable.id, ids)),
        db
          .select({
            id: fileUploadsTable.id,
          })
          .from(fileUploadsTable)
          .where(inArray(fileUploadsTable.id, ids)),
      ]);
      return [
        ...files,
        ...uploads,
      ].map((row) => row.id);
    });

    return {
      data: result,
    };
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
      };
    }
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isPostgreSQLError(error)) {
      switch (error.cause.code) {
        case "40001":
        case "40P01": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.DATABASE,
          });
          return {
            error: {
              code: CustomError.codes.FATAL,
              message: "Fatal",
            },
          };
        }
      }
    }

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
