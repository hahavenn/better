import { asc, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import NotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

import { notesTable } from "~~/server/db/schemas/notes.js";
import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Move selected notes or every source note to another workspace atomically.
 *
 * @description Locks both workspace lists, validates selected membership,
 * repairs the source order, inserts the moved source-ordered block at the
 * target head, and runs the workspace timestamp cascade in one transaction.
 *
 * @param sourceWorkspaceId - Workspace currently containing the notes
 * @param noteIds - Unique selected ids, or `null` for every source note
 * @param targetWorkspaceId - Workspace receiving the notes
 * @param updatedAt - One timestamp for every changed note and workspace
 * @param runCascadeUpdateTransaction - Callback that touches both workspaces
 * @return Moved full notes in source display order
 */
export default async function (
  sourceWorkspaceId: DbWorkspace["id"],
  noteIds: readonly DbNote["id"][] | null,
  targetWorkspaceId: DbWorkspace["id"],
  updatedAt: DbNote["updatedAt"],
  runCascadeUpdateTransaction: (tx: Transaction) => Promise<void>,
): RepositoryResult<DbNoteWithValues[]> {
  try {
    const moved = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const workspaceIds = [
          sourceWorkspaceId,
          targetWorkspaceId,
        ].sort();
        const workspaceNotes = await tx
          .select()
          .from(notesTable)
          .where(inArray(notesTable.workspaceId, workspaceIds))
          .orderBy(
            asc(notesTable.workspaceId),
            asc(notesTable.createdAt),
            asc(notesTable.id),
          )
          .for("update");

        const sourceNotes = workspaceNotes.filter(
          (note) => note.workspaceId === sourceWorkspaceId,
        );
        const targetNotes = workspaceNotes.filter(
          (note) => note.workspaceId === targetWorkspaceId,
        );
        const orderedSource = NotesHelper.sortByAfterId(sourceNotes);
        const orderedTarget = NotesHelper.sortByAfterId(targetNotes);
        const requestedIds = noteIds === null ? null : new Set(noteIds);
        const notesToMove =
          requestedIds === null
            ? orderedSource
            : orderedSource.filter((note) => requestedIds.has(note.id));

        if (requestedIds !== null && notesToMove.length !== requestedIds.size) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Note not found",
          });
        }

        if (notesToMove.length === 0) {
          return [];
        }

        const movedIds = new Set(notesToMove.map((note) => note.id));
        const sourceSurvivors = orderedSource.filter(
          (note) => !movedIds.has(note.id),
        );

        for (const [index, note] of sourceSurvivors.entries()) {
          const afterId = sourceSurvivors[index - 1]?.id ?? null;
          if (note.afterId === afterId) {
            continue;
          }

          // biome-ignore lint/performance/noAwaitInLoops: every link update belongs to this transaction
          await tx
            .update(notesTable)
            .set({
              afterId,
              updatedAt,
            })
            .where(eq(notesTable.id, note.id));
        }

        const movedRows: DbNote[] = [];
        for (const [index, note] of notesToMove.entries()) {
          const afterId = movedRows[index - 1]?.id ?? null;
          // biome-ignore lint/performance/noAwaitInLoops: every moved note belongs to this transaction
          const [updated] = await tx
            .update(notesTable)
            .set({
              afterId,
              updatedAt,
              workspaceId: targetWorkspaceId,
            })
            .where(eq(notesTable.id, note.id))
            .returning();
          if (!updated) {
            throw CustomError.create({
              code: CustomError.codes.NOT_FOUND,
              message: "Note not found",
            });
          }
          movedRows.push(updated);
        }

        for (const [index, note] of orderedTarget.entries()) {
          const afterId = orderedTarget[index - 1]?.id ?? movedRows.at(-1)?.id;
          if (note.afterId === afterId) {
            continue;
          }

          // biome-ignore lint/performance/noAwaitInLoops: every link update belongs to this transaction
          await tx
            .update(notesTable)
            .set({
              afterId,
              updatedAt,
            })
            .where(eq(notesTable.id, note.id));
        }

        await runCascadeUpdateTransaction(tx);

        const values = await tx
          .select()
          .from(notesValuesTable)
          .where(
            inArray(notesValuesTable.noteId, [
              ...movedIds,
            ]),
          )
          .orderBy(asc(notesValuesTable.createdAt), asc(notesValuesTable.id));

        return movedRows.map((note) => ({
          ...note,
          values: values.filter((value) => value.noteId === note.id),
        }));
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
