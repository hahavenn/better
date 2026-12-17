import { and, eq, isNull } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { DbFileUpload } from "~~/server/types/files.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Read owned generic resources without inspecting any consumer tables.
 *
 * @param userId - Authenticated owner
 * @param id - Optional resource UUID; otherwise list unfinished resources
 *
 * @return Upload records
 */
export default async function (
  userId: string,
  id?: string,
): RepositoryResult<DbFileUpload[]> {
  try {
    const result = await withDbRetry(() =>
      db
        .select()
        .from(fileUploadsTable)
        .where(
          and(
            eq(fileUploadsTable.userId, userId),
            id ? eq(fileUploadsTable.id, id) : isNull(fileUploadsTable.fileId),
          ),
        ),
    );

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
