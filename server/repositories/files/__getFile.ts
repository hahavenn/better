import { and, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { DbFile, DbFileUpload } from "~~/server/types/files.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Read an owned original and its optional registered lifecycle consumer.
 *
 * @param id - Original UUID
 * @param userId - Authenticated owner
 *
 * @return Original and consumer, or undefined
 */
export default async function (
  id: string,
  userId: string,
): RepositoryResult<
  | {
      file: DbFile;
      consumer: DbFileUpload["consumer"];
    }
  | undefined
> {
  try {
    const result = await withDbRetry(async () => {
      const [row] = await db
        .select({
          file: filesTable,
          consumer: fileUploadsTable.consumer,
        })
        .from(filesTable)
        .innerJoin(fileUploadsTable, eq(fileUploadsTable.fileId, filesTable.id))
        .where(and(eq(filesTable.id, id), eq(filesTable.userId, userId)))
        .limit(1);
      return row;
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
