import { and, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Find upload bindings accessible to an owner in one batch.
 *
 * @param userId - Authenticated owner
 * @param ids - Generic resource UUIDs
 *
 * @return Accessible resource UUIDs
 */
export default async function (
  userId: string,
  ids: string[],
): RepositoryResult<string[]> {
  try {
    const result = await withDbRetry(async () => {
      if (ids.length === 0) {
        return [];
      }
      const rows = await db
        .select({
          id: noteFileUploadsTable.uploadId,
        })
        .from(noteFileUploadsTable)
        .innerJoin(notesTable, eq(notesTable.id, noteFileUploadsTable.noteId))
        .innerJoin(spacesTable, eq(spacesTable.id, notesTable.spaceId))
        .where(
          and(
            inArray(noteFileUploadsTable.uploadId, ids),
            eq(spacesTable.userId, userId),
          ),
        );
      return rows.map((row) => row.id);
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
