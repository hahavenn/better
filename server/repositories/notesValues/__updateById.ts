import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { DbNoteValue } from "~~/server/types/notesValues.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { NoteValueDataToUpdate } from "~~/shared/types/notesValues.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Update noteValue by given id
 */
export default async function (
  id: DbNoteValue["id"],
  toUpdate: NoteValueDataToUpdate,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db
        .update(notesValuesTable)
        .set(toUpdate)
        .where(eq(notesValuesTable.id, id))
        .returning({
          id: notesValuesTable.id,
        })
        .then((r) => r[0]),
    );

    return {
      data: {
        success: true,
      },
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isSQLiteError(error)) {
      switch (error.cause.code) {
        case "SQLITE_BUSY": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.SQLITE,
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
