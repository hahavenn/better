import { and, eq, isNull } from "drizzle-orm";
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
 * Move a note to the head of another workspace.
 *
 * @description
 * Re-links the source followers and target heads, moves the note, and runs
 * the workspace timestamp cascade inside one transaction.
 *
 * @param noteId - Note id to move
 * @param targetWorkspaceId - Destination workspace id
 * @param updatedAt - One timestamp for every changed row
 * @param runCascadeUpdateTransaction - Callback that touches both workspaces
 * @return Updated note row or `undefined` when it disappeared concurrently
 */
export default async function (
  noteId: DbNote["id"],
  targetWorkspaceId: DbWorkspace["id"],
  updatedAt: DbNote["updatedAt"],
  runCascadeUpdateTransaction: (tx: Transaction) => Promise<void>,
): RepositoryResult<DbNote | undefined> {
  try {
    const moved = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const [source] = await tx
          .select({
            afterId: notesTable.afterId,
          })
          .from(notesTable)
          .where(eq(notesTable.id, noteId))
          .for("update");

        if (!source) {
          return;
        }

        await tx
          .update(notesTable)
          .set({
            afterId: source.afterId,
            updatedAt,
          })
          .where(eq(notesTable.afterId, noteId));

        await tx
          .update(notesTable)
          .set({
            afterId: noteId,
            updatedAt,
          })
          .where(
            and(
              eq(notesTable.workspaceId, targetWorkspaceId),
              isNull(notesTable.afterId),
            ),
          );

        const [updated] = await tx
          .update(notesTable)
          .set({
            afterId: null,
            updatedAt,
            workspaceId: targetWorkspaceId,
          })
          .where(eq(notesTable.id, noteId))
          .returning();

        await runCascadeUpdateTransaction(tx);

        return updated;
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
