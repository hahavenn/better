import { and, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Check a live original reference through an owned note.
 *
 * @param userId - Authenticated owner
 * @param id - Published original UUID
 *
 * @return Whether an owned item still references this original
 */
export default async function (
  userId: string,
  id: string,
): RepositoryResult<boolean> {
  try {
    const result = await withDbRetry(async () => {
      const rows = await db
        .select({
          id: noteItemsTable.id,
        })
        .from(noteItemsTable)
        .innerJoin(notesTable, eq(notesTable.id, noteItemsTable.noteId))
        .innerJoin(spacesTable, eq(spacesTable.id, notesTable.spaceId))
        .where(
          and(eq(noteItemsTable.fileId, id), eq(spacesTable.userId, userId)),
        )
        .limit(1);
      return rows.length > 0;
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
