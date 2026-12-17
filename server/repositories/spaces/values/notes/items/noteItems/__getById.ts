import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

import __selectWithFiles from "./__selectWithFiles.js";

/**
 * Get note item data by id
 *
 * @param toReturn - list of fields to return
 */
export default async function (
  id: DbNoteItem["id"],
): RepositoryResult<NoteItemBase | undefined>;
export default async function (
  id: DbNoteItem["id"],
  toReturn: [
    keyof DbNoteItem,
    ...(keyof DbNoteItem)[],
  ],
): RepositoryResult<Partial<DbNoteItem> | undefined>;
export default async function (
  id: DbNoteItem["id"],
  toReturn?: [
    keyof DbNoteItem,
    ...(keyof DbNoteItem)[],
  ],
): RepositoryResult<NoteItemBase | Partial<DbNoteItem> | undefined> {
  try {
    const toReturnFields = toReturn
      ? Object.fromEntries(
          toReturn.map((f) => [
            f,
            noteItemsTable[f],
          ]),
        )
      : undefined;

    if (toReturnFields) {
      const [note] = await withDbRetry(() =>
        db
          .select(toReturnFields)
          .from(noteItemsTable)
          .where(eq(noteItemsTable.id, id)),
      );
      return {
        data: note as Partial<DbNoteItem> | undefined,
      };
    }
    const [note] = await withDbRetry(() =>
      __selectWithFiles(db, eq(noteItemsTable.id, id)),
    );
    return {
      data: note,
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
