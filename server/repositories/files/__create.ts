import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type {
  DbFileUpload,
  FileUploadReservationOptions,
} from "~~/server/types/files.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { FilesToCreateUploads } from "~~/shared/types/files.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Reserve independent uploads and optionally bind a consumer in the same
 * transaction.
 *
 * @param userId - Authenticated owner
 * @param input - Generic original descriptors
 * @param options - Server-owned consumer and transactional binding callback
 *
 * @return Reserved records in input order
 */
export default async function (
  userId: string,
  input: FilesToCreateUploads,
  options: FileUploadReservationOptions,
): RepositoryResult<DbFileUpload[]> {
  try {
    const result = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const ids = input.files.map((file) => file.id);
        const published = await tx
          .select({
            id: filesTable.id,
          })
          .from(filesTable)
          .where(inArray(filesTable.id, ids));
        const now = new Date().toISOString();
        await tx
          .insert(fileUploadsTable)
          .values(
            input.files.map((file) => ({
              ...file,
              consumer: options.consumer,
              userId,
              createdAt: now,
              updatedAt: now,
            })),
          )
          .onConflictDoNothing();
        const rows = await tx
          .select()
          .from(fileUploadsTable)
          .where(inArray(fileUploadsTable.id, ids))
          .for("update");
        if (
          rows.length !== ids.length ||
          rows.some(
            (row) =>
              row.userId !== userId ||
              row.consumer !== options.consumer ||
              !input.files.some(
                (file) =>
                  file.id === row.id &&
                  file.name === row.name &&
                  file.mime === row.mime &&
                  file.size === row.size,
              ) ||
              (published.some((file) => file.id === row.id) &&
                row.fileId !== row.id),
          )
        ) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Upload not found",
          });
        }
        const ordered = input.files.flatMap((file) =>
          rows.filter((row) => row.id === file.id),
        );
        await options.runCreateTransaction?.(tx, ordered);
        return ordered;
      }),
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
