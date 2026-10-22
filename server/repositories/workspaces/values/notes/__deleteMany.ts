import { and, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Delete selected notes or every note in a workspace atomically.
 *
 * @description
 * A `null` id list is the explicit internal representation of delete-all.
 * Selected deletion is strict: every requested id must belong to the workspace.
 * Surviving notes that follow deleted notes are linked to the nearest surviving
 * predecessor before the targets are deleted.
 *
 * @param workspaceId - Workspace whose notes may be deleted
 * @param noteIds - Unique note ids to delete, or `null` to delete every note
 * @param runCascadeUpdateTransaction - Optional callback to touch the parent
 * workspace within the same transaction
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  noteIds: readonly DbNote["id"][] | null,
  runCascadeUpdateTransaction?: (tx: Transaction) => Promise<void>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const workspaceNotes = await tx
          .select({
            afterId: notesTable.afterId,
            id: notesTable.id,
          })
          .from(notesTable)
          .where(eq(notesTable.workspaceId, workspaceId))
          .for("update");

        const requestedIds = noteIds === null ? null : new Set(noteIds);
        const deletedIds =
          requestedIds ?? new Set(workspaceNotes.map((note) => note.id));

        if (
          requestedIds !== null &&
          workspaceNotes.filter((note) => requestedIds.has(note.id)).length !==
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
          workspaceNotes.map((note) => [
            note.id,
            note,
          ]),
        );

        for (const note of workspaceNotes) {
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
            ? eq(notesTable.workspaceId, workspaceId)
            : and(
                eq(notesTable.workspaceId, workspaceId),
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
