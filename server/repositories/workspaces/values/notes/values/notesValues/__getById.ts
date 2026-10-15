import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Get noteValue data by id
 *
 * @param toReturn - list of fields to return
 */
export default async function (
  id: DbNoteValue["id"],
): RepositoryResult<DbNoteValue>;
export default async function (
  id: DbNoteValue["id"],
  toReturn: [
    keyof DbNoteValue,
    ...(keyof DbNoteValue)[],
  ],
): RepositoryResult<Partial<DbNoteValue> | undefined>;
export default async function (
  id: DbNoteValue["id"],
  toReturn?: [
    keyof DbNoteValue,
    ...(keyof DbNoteValue)[],
  ],
): RepositoryResult<DbNoteValue | Partial<DbNoteValue> | undefined> {
  try {
    const toReturnFields = toReturn
      ? Object.fromEntries(
          toReturn.map((f) => [
            f,
            notesValuesTable[f],
          ]),
        )
      : undefined;

    const note = await withDbRetry(() =>
      (toReturnFields ? db.select(toReturnFields) : db.select())
        .from(notesValuesTable)
        .where(eq(notesValuesTable.id, id))
        .then((r) => r[0]),
    );

    if (toReturn) {
      return {
        data: note as DbNoteValue | undefined,
      };
    }

    return {
      data: note as Partial<DbNoteValue> | undefined,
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
