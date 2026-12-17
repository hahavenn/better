import { and, eq, sql } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { DbFileUpload } from "~~/server/types/files.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Bind immutable content identity, accepting the same value on retry.
 *
 * @param id - Authorized resource UUID
 * @param fingerprint - Full-content identity
 *
 * @return Updated upload or undefined on mismatch
 */
export default async function (
  id: string,
  fingerprint: string,
): RepositoryResult<DbFileUpload | undefined> {
  try {
    const result = await withDbRetry(async () => {
      const [row] = await db
        .update(fileUploadsTable)
        .set({
          fingerprint,
          updatedAt: new Date().toISOString(),
        })
        .where(
          and(
            eq(fileUploadsTable.id, id),
            sql`(${fileUploadsTable.fingerprint} is null or ${fileUploadsTable.fingerprint} = ${fingerprint})`,
          ),
        )
        .returning();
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
