import { inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

import __runCreateMultipleTransaction from "./__runCreateMultipleTransaction.js";
import __selectWithFiles from "./__selectWithFiles.js";

/**
 * Create note items
 *
 * @param toCreate - list of note items to create
 * @param runCascadeUpdateTransaction - optional callback to cascade `updatedAt`
 * up the hierarchy (e.g. touch the parent note and space) within the same
 * transaction
 *
 * @return Created public items with joined file metadata, in input order
 */
export default async function (
  toCreate: DbNoteItem[],
  runCascadeUpdateTransaction?: (tx: Transaction) => Promise<void>,
): RepositoryResult<NoteItemBase[]> {
  try {
    const created = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const createTransaction = await __runCreateMultipleTransaction(
          tx,
          toCreate,
        );
        if (createTransaction.error) {
          throw createTransaction.error;
        }

        if (runCascadeUpdateTransaction) {
          await runCascadeUpdateTransaction(tx);
        }
        const rows = await __selectWithFiles(
          tx,
          inArray(
            noteItemsTable.id,
            toCreate.map((item) => item.id),
          ),
        );
        const byId = new Map(
          rows.map((item) => [
            item.id,
            item,
          ]),
        );
        return toCreate.map((item) => {
          const result = byId.get(item.id);
          if (!result) {
            throw CustomError.create({
              code: CustomError.codes.FATAL,
              message: "Created item not found",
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
