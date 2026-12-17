import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type {
  DbErrorReport,
  DbErrorReportAttachment,
} from "~~/server/types/errorReport.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { errorReportAttachmentsTable } from "~~/server/db/schemas/errorReportAttachments.js";
import { errorReportsTable } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * Create an error report.
 *
 * @param toCreate - Complete report entity to insert
 * @param attachments - Metadata for originals already written to private storage
 * @return Created report or a mapped repository error
 */
export default async function (
  toCreate: DbErrorReport,
  attachments: DbErrorReportAttachment[] = [],
): RepositoryResult<DbErrorReport> {
  try {
    const report = await withDbRetry(() => {
      if (attachments.length === 0) {
        return db
          .insert(errorReportsTable)
          .values(toCreate)
          .returning()
          .then((rows) => rows[0]);
      }
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(errorReportsTable)
          .values(toCreate)
          .returning();
        if (!created) {
          throw CustomError.create({
            code: CustomError.codes.FATAL,
            message: "Unknown error when creating error report",
          });
        }
        await tx.insert(errorReportAttachmentsTable).values(attachments);
        return created;
      });
    });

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
