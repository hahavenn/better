import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Get note data (without values) by id
 *
 * @param toReturn - list of fields to return
 */
export default async function (id: DbNote["id"]): RepositoryResult<DbNote>;
export default async function (
  id: DbNote["id"],
  toReturn: [
    keyof DbNote,
    ...(keyof DbNote)[],
  ],
): RepositoryResult<Partial<DbNote> | undefined>;
export default async function (
  id: DbNote["id"],
  toReturn?: [
    keyof DbNote,
    ...(keyof DbNote)[],
  ],
): RepositoryResult<DbNote | Partial<DbNote> | undefined> {
  try {
    const toReturnFields = toReturn
      ? Object.fromEntries(
          toReturn.map((f) => [
            f,
            notesTable[f],
          ]),
        )
      : undefined;

    const note = await withDbRetry(() =>
      (toReturnFields ? db.select(toReturnFields) : db.select())
        .from(notesTable)
        .where(eq(notesTable.id, id))
        .then((r) => r[0]),
    );

    if (toReturn) {
      return {
        data: note as DbNote | undefined,
      };
    }

    return {
      data: note as Partial<DbNote> | undefined,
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
