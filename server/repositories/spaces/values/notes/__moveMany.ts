import { asc, eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";
import NotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

import __selectWithFiles from "./items/noteItems/__selectWithFiles.js";

/**
 * Move selected notes or every source note to another space atomically.
 *
 * @description
 * Locks both space lists, validates selected membership,
 * repairs the source order, inserts the moved source-ordered block at the
 * target head, and runs the space timestamp cascade in one transaction.
 *
 * @param sourceSpaceId - Space currently containing the notes
 * @param noteIds - Unique selected ids, or `null` for every source note
 * @param targetSpaceId - Space receiving the notes
 * @param updatedAt - One timestamp for every changed note and space
 * @param runCascadeUpdateTransaction - Callback that touches both spaces
 *
 * @return Moved full notes in source display order
 */
export default async function (
  sourceSpaceId: DbSpace["id"],
  noteIds: readonly DbNote["id"][] | null,
  targetSpaceId: DbSpace["id"],
  updatedAt: DbNote["updatedAt"],
  runCascadeUpdateTransaction: (tx: Transaction) => Promise<void>,
): RepositoryResult<NoteBaseWithItems[]> {
  try {
    const moved = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const spaceIds = [
          sourceSpaceId,
          targetSpaceId,
        ].sort((left, right) => (left < right ? -1 : left > right ? 1 : 0));
        const spaceNotes = await tx
          .select()
          .from(notesTable)
          .where(inArray(notesTable.spaceId, spaceIds))
          .orderBy(
            asc(notesTable.spaceId),
            asc(notesTable.createdAt),
            asc(notesTable.id),
          )
          .for("update");

        const sourceNotes = spaceNotes.filter(
          (note) => note.spaceId === sourceSpaceId,
        );
        const targetNotes = spaceNotes.filter(
          (note) => note.spaceId === targetSpaceId,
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
              spaceId: targetSpaceId,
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

        const items = await __selectWithFiles(
          tx,
          inArray(noteItemsTable.noteId, [
            ...movedIds,
          ]),
        );

        return movedRows.map((note) => ({
          ...note,
          items: items.filter((item) => item.noteId === note.id),
        }));
      }),
    );

    return {
      data: moved,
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
