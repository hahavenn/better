import { and, asc, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type {
  DbNote,
  NoteChecklistUpdateMode,
} from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Set checklist mode for selected notes or every note atomically.
 *
 * @description Locks the workspace notes, validates selected membership,
 * applies at most two grouped updates, and runs completion reset/workspace
 * timestamp work in the same transaction. An empty all-mode is a no-op.
 *
 * @param workspaceId - Workspace containing the notes
 * @param mode - Selected per-note updates or an explicit all-mode target
 * @param updatedAt - One timestamp for the complete operation
 * @param runCascadeUpdateTransaction - Completion reset and workspace touch
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  mode: NoteChecklistUpdateMode,
  updatedAt: DbNote["updatedAt"],
  runCascadeUpdateTransaction: (
    tx: Transaction,
    disabledIds: readonly DbNote["id"][],
  ) => Promise<void>,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const workspaceNotes = await tx
          .select({
            id: notesTable.id,
          })
          .from(notesTable)
          .where(eq(notesTable.workspaceId, workspaceId))
          .orderBy(asc(notesTable.id))
          .for("update");

        const workspaceNoteIds = new Set(workspaceNotes.map(({ id }) => id));
        const updates =
          mode.type === "all"
            ? workspaceNotes.map(({ id }) => ({
                enabled: mode.enabled,
                id,
              }))
            : mode.updates;

        if (
          mode.type === "selected" &&
          updates.some(({ id }) => !workspaceNoteIds.has(id))
        ) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Note not found",
          });
        }

        if (updates.length === 0) {
          return;
        }

        const enabledIds = updates
          .filter(({ enabled }) => enabled)
          .map(({ id }) => id);
        const disabledIds = updates
          .filter(({ enabled }) => !enabled)
          .map(({ id }) => id);

        for (const [enabled, ids] of [
          [
            true,
            enabledIds,
          ],
          [
            false,
            disabledIds,
          ],
        ] as const) {
          if (ids.length === 0) {
            continue;
          }

          // biome-ignore lint/performance/noAwaitInLoops: the two grouped updates belong to one transaction
          await tx
            .update(notesTable)
            .set({
              canBeComplete: enabled,
              updatedAt,
            })
            .where(
              and(
                eq(notesTable.workspaceId, workspaceId),
                inArray(notesTable.id, ids),
              ),
            );
        }

        await runCascadeUpdateTransaction(tx, disabledIds);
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
