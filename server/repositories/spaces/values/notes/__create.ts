import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

import __runCreateMultipleWithNoteItemsTransaction from "./__runCreateMultipleWithNoteItemsTransaction.js";
import __selectWithItems from "./__selectWithItems.js";

/**
 * Create notes
 *
 * @param toCreate - list of notes to create
 * @param runCascadeUpdateTransaction - optional callback to cascade `updatedAt`
 * up the hierarchy (e.g. touch the parent space) within the same transaction
 *
 * @return Created public notes with joined item metadata, in input order
 */
export default async function (
  toCreate: Parameters<typeof __runCreateMultipleWithNoteItemsTransaction>[1],
  runCascadeUpdateTransaction?: (tx: Transaction) => Promise<void>,
): RepositoryResult<NoteBaseWithItems[]> {
  try {
    const created = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const createTransactionResult =
          await __runCreateMultipleWithNoteItemsTransaction(tx, toCreate);
        if (createTransactionResult.error) {
          throw createTransactionResult.error;
        }

        if (runCascadeUpdateTransaction) {
          await runCascadeUpdateTransaction(tx);
        }
        const rows = await __selectWithItems(
          tx,
          inArray(
            notesTable.id,
            toCreate.map((note) => note.id),
          ),
        );
        const byId = new Map(
          rows.map((note) => [
            note.id,
            note,
          ]),
        );
        return toCreate.map((note) => {
          const result = byId.get(note.id);
          if (!result) {
            throw CustomError.create({
              code: CustomError.codes.FATAL,
              message: "Created note not found",
            });
          }
          return result;
        });
      }),
    );

    return {
      data: created,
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
