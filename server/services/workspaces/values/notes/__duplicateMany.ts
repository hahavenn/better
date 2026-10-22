import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import NotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Duplicate selected notes or every note in a workspace atomically.
 *
 * @description
 * A `null` id list is the explicit internal representation of duplicate-all.
 * Selected duplication is strict: every requested id must belong to the
 * workspace. Targets are processed in display order, and every copy is placed
 * immediately before its original within the creation transaction.
 *
 * @param workspaceId - Workspace whose notes may be duplicated
 * @param noteIds - Unique note ids to duplicate, or `null` for every note
 *
 * @return created duplicates in source display order or repository error
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  noteIds: readonly DbNote["id"][] | null,
): Promise<
  | {
      data: DbNoteWithValues[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const workspaceNotesResult =
    await NotesRepository.getByWorkspaceId(workspaceId);
  if (workspaceNotesResult.error) {
    return {
      error: workspaceNotesResult.error,
    };
  }

  const orderedNotes = NotesHelper.sortByAfterId(workspaceNotesResult.data);
  const requestedIds = noteIds === null ? null : new Set(noteIds);
  const originals =
    requestedIds === null
      ? orderedNotes
      : orderedNotes.filter((note) => requestedIds.has(note.id));

  if (requestedIds !== null && originals.length !== requestedIds.size) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      }),
    };
  }

  if (originals.length === 0) {
    return {
      data: [],
    };
  }

  const existingNoteIds = new Set(
    workspaceNotesResult.data.map((note) => note.id),
  );
  const displayPredecessors = new Map(
    orderedNotes.map((note, index) => [
      note.id,
      orderedNotes[index - 1]?.id ?? null,
    ]),
  );
  const preparedToCreate = await __prepareToCreate(
    originals.map((original) => ({
      afterId: displayPredecessors.get(original.id) ?? null,
      canBeComplete: original.canBeComplete,
      createdAt: null,
      name: original.name,
      updatedAt: null,
      values: original.values.map((value) => ({
        complete: value.complete,
        createdAt: null,
        type: value.type,
        updatedAt: null,
        value: value.value,
      })),
      workspaceId: original.workspaceId,
    })),
    {
      existingNoteIds,
    },
  );

  const operationUpdatedAt = preparedToCreate.at(-1)?.updatedAt;
  if (!operationUpdatedAt || preparedToCreate.length !== originals.length) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const createResult = await NotesRepository.create(
    preparedToCreate,
    async (tx) => {
      for (const [index, original] of originals.entries()) {
        const duplicate = preparedToCreate[index];
        if (!duplicate) {
          throw CustomError.create({
            code: CustomError.codes.FATAL,
            message: "Fatal",
          });
        }

        // biome-ignore lint/performance/noAwaitInLoops: every re-link belongs to this transaction and must finish before commit
        await NotesRepository.runSetAfterIdByIdTransaction(
          tx,
          original.id,
          duplicate.id,
          operationUpdatedAt,
        );
      }

      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        workspaceId,
        operationUpdatedAt,
      );
    },
  );
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }

  return {
    data: preparedToCreate,
  };
}
