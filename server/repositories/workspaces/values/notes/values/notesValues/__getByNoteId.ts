import { asc, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Get all note values of the note by noteId
 *
 * @description
 * Values are returned in ascending `createdAt` order (the note's display
 * order — new values go last)
 *
 * @param noteId - id of the note to get values of
 */
export default async function (
  noteId: DbNoteValue["noteId"],
): RepositoryResult<DbNoteValue[]> {
  try {
    const dbResult = await withDbRetry(() =>
      db
        .select()
        .from(notesValuesTable)
        .where(eq(notesValuesTable.noteId, noteId))
        .orderBy(asc(notesValuesTable.createdAt)),
    );

    return {
      data: dbResult,
    };
  } catch (error) {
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
