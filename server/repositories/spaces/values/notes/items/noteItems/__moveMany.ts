import { and, asc, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";

import db from "~~/server/db/index.js";

/** Move a strict selection of note items atomically. */
export default async function (
  sourceNoteId: DbNoteItem["noteId"],
  noteItemIds: readonly DbNoteItem["id"][],
  targetNoteId: DbNoteItem["noteId"],
  resetComplete: boolean,
  updatedAt: DbNoteItem["updatedAt"],
  runCascadeUpdateTransaction: (tx: Transaction) => Promise<void>,
): RepositoryResult<DbNoteItem[]> {
  try {
    const moved = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const selected = await tx
          .select()
          .from(noteItemsTable)
          .where(
            and(
              eq(noteItemsTable.noteId, sourceNoteId),
              inArray(noteItemsTable.id, noteItemIds),
            ),
          )
          .orderBy(asc(noteItemsTable.createdAt), asc(noteItemsTable.id))
          .for("update");

        if (selected.length !== noteItemIds.length) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Note item not found",
          });
        }

        const updated = await tx
          .update(noteItemsTable)
          .set({
            ...(resetComplete
              ? {
                  complete: false,
                }
              : {}),
            noteId: targetNoteId,
            updatedAt,
          })
          .where(
            and(
              eq(noteItemsTable.noteId, sourceNoteId),
              inArray(noteItemsTable.id, noteItemIds),
            ),
          )
          .returning();

        if (updated.length !== selected.length) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Note item not found",
          });
        }

        await runCascadeUpdateTransaction(tx);
        const updatedById = new Map(
          updated.map((item) => [
            item.id,
            item,
          ]),
        );
        return selected.map((item) => {
          const movedItem = updatedById.get(item.id);
          if (!movedItem) {
            throw CustomError.create({
              code: CustomError.codes.FATAL,
              message: "Fatal",
            });
          }
          return movedItem;
        });
      }),
    );

    return {
      data: moved,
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
        case "40P01":
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        default:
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

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
