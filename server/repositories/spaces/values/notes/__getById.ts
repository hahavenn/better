import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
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
