import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { DbErrorReport } from "~~/server/types/errorReport.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * Create an error report.
 *
 * @param toCreate - Complete report entity to insert
 * @return Created report or a mapped repository error
 */
export default async function (
  toCreate: DbErrorReport,
): RepositoryResult<DbErrorReport> {
  try {
    const report = await withDbRetry(() =>
      db
        .insert(errorReportsTable)
        .values(toCreate)
        .returning()
        .then((rows) => rows[0]),
    );

    if (!report) {
      throw CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Unknown error when creating error report",
      });
    }

    return {
      data: report,
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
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
