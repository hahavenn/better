import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * Resolve report parents which still own private attachment directories.
 *
 * @param ids - Parent UUIDs discovered by disk reconciliation
 * @return Live parent IDs or a mapped database error
 */
export default async function (ids: string[]): RepositoryResult<string[]> {
  try {
    if (ids.length === 0) {
      return {
        data: [],
      };
    }
    const rows = await withDbRetry(() =>
      db
        .select({
          id: errorReportsTable.id,
        })
        .from(errorReportsTable)
        .where(inArray(errorReportsTable.id, ids)),
    );
    return {
      data: rows.map((row) => row.id),
    };
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
      };
    }
    if (isPostgreSQLError(error)) {
      if (
        [
          "40001",
          "40P01",
        ].includes(error.cause.code)
      ) {
        return {
          error: {
            code: CustomError.codes.RETRY,
            message: "Try again later",
          },
        };
      }
      logger(error.cause.code, {
        type: LOG_TYPES.DATABASE,
      });
    } else {
      logger(error);
    }
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
