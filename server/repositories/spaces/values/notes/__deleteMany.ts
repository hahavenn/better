import { and, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Delete selected notes or every note in a space atomically.
 *
 * @description
 * A `null` id list is the explicit internal representation of delete-all.
 * Selected deletion is strict: every requested id must belong to the space.
 * Surviving notes that follow deleted notes are linked to the nearest surviving
 * predecessor before the targets are deleted.
 *
 * @param spaceId - Space whose notes may be deleted
 * @param noteIds - Unique note ids to delete, or `null` to delete every note
 * @param runCascadeUpdateTransaction - Optional callback to touch the parent
 * space within the same transaction
 */
export default async function (
  spaceId: DbSpace["id"],
  noteIds: readonly DbNote["id"][] | null,
  runCascadeUpdateTransaction?: (tx: Transaction) => Promise<void>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const spaceNotes = await tx
          .select({
            afterId: notesTable.afterId,
            id: notesTable.id,
          })
          .from(notesTable)
          .where(eq(notesTable.spaceId, spaceId))
          .for("update");

        const requestedIds = noteIds === null ? null : new Set(noteIds);
        const deletedIds =
          requestedIds ?? new Set(spaceNotes.map((note) => note.id));

        if (
          requestedIds !== null &&
          spaceNotes.filter((note) => requestedIds.has(note.id)).length !==
            requestedIds.size
        ) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Note not found",
          });
        }

        if (deletedIds.size === 0) {
          return;
        }

        const notesById = new Map(
          spaceNotes.map((note) => [
            note.id,
            note,
          ]),
        );

        for (const note of spaceNotes) {
          if (deletedIds.has(note.id) || !deletedIds.has(note.afterId ?? "")) {
            continue;
          }

          let afterId = note.afterId;
          const visitedIds = new Set<DbNote["id"]>();

          while (afterId !== null && deletedIds.has(afterId)) {
            if (visitedIds.has(afterId)) {
              afterId = null;
              break;
            }

            visitedIds.add(afterId);
            afterId = notesById.get(afterId)?.afterId ?? null;
          }

          // biome-ignore lint/performance/noAwaitInLoops: every link repair belongs to this transaction and must finish before deletion
          await tx
            .update(notesTable)
            .set({
              afterId,
            })
            .where(eq(notesTable.id, note.id));
        }

        const deleteCondition =
          noteIds === null
            ? eq(notesTable.spaceId, spaceId)
            : and(
                eq(notesTable.spaceId, spaceId),
                inArray(notesTable.id, noteIds),
              );

        await tx.delete(notesTable).where(deleteCondition);

        if (runCascadeUpdateTransaction) {
          await runCascadeUpdateTransaction(tx);
        }
      }),
    );

    return {
      data: {
        success: true,
      },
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
