import { eq } from "drizzle-orm";
import { isSQLiteError, logger } from "#imports";

import type { DbNoteValue } from "~~/server/types/notesValues.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Delete noteValue by id
 */
export default async function (id: DbNoteValue["id"]): RepositoryResult<{
  success: true;
}> {
  try {
    await db.delete(notesValuesTable).where(eq(notesValuesTable.id, id));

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
      switch (error.cause.rawCode) {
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
