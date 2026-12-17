import { and, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { FileConsumerAdapter } from "~~/server/types/files.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Publish a verified original with optional consumer work atomically.
 *
 * @param id - Resource UUID
 * @param userId - Authenticated owner
 * @param runFinishTransaction - Consumer-owned attachment callback
 *
 * @return Stable generic publication result
 */
export default async function (
  id: string,
  userId: string,
  runFinishTransaction?: FileConsumerAdapter["runFinishTransaction"],
): RepositoryResult<{
  fileId: string;
}> {
  try {
    const result = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const [upload] = await tx
          .select()
          .from(fileUploadsTable)
          .where(
            and(
              eq(fileUploadsTable.id, id),
              eq(fileUploadsTable.userId, userId),
            ),
          )
          .for("update");
        if (!upload?.fingerprint) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Upload not found",
          });
        }
        if (upload.fileId) {
          return {
            fileId: upload.fileId,
          };
        }
        const now = new Date().toISOString();
        await tx.insert(filesTable).values({
          id,
          fingerprint: upload.fingerprint,
          mime: upload.mime,
          name: upload.name,
          size: upload.size,
          userId,
          createdAt: now,
          updatedAt: now,
        });
        await runFinishTransaction?.(tx, upload);
        await tx
          .update(fileUploadsTable)
          .set({
            fileId: id,
            updatedAt: now,
          })
          .where(eq(fileUploadsTable.id, id));
        return {
          fileId: id,
        };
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
