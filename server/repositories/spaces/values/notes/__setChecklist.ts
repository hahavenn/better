import { and, asc, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type {
  DbNote,
  NoteChecklistUpdateMode,
} from "~~/server/types/spaces/values/notes/index.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Set checklist mode for selected notes or every note atomically.
 *
 * @description Locks the space notes, validates selected membership,
 * applies at most two grouped updates, and runs completion reset/space
 * timestamp work in the same transaction. An empty all-mode is a no-op.
 *
 * @param spaceId - Space containing the notes
 * @param mode - Selected per-note updates or an explicit all-mode target
 * @param updatedAt - One timestamp for the complete operation
 * @param runCascadeUpdateTransaction - Completion reset and space touch
 */
export default async function (
  spaceId: DbSpace["id"],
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
        const spaceNotes = await tx
          .select({
            id: notesTable.id,
          })
          .from(notesTable)
          .where(eq(notesTable.spaceId, spaceId))
          .orderBy(asc(notesTable.id))
          .for("update");

        const spaceNoteIds = new Set(spaceNotes.map(({ id }) => id));
        const updates =
          mode.type === "all"
            ? spaceNotes.map(({ id }) => ({
                enabled: mode.enabled,
                id,
              }))
            : mode.updates;

        if (
          mode.type === "selected" &&
          updates.some(({ id }) => !spaceNoteIds.has(id))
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
              and(eq(notesTable.spaceId, spaceId), inArray(notesTable.id, ids)),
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
