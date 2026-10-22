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
 * Copy selected notes or every note into another workspace atomically.
 *
 * @description
 * A `null` id list is the explicit internal representation of copy-all.
 * Selected copying is strict: every requested id must belong to the source
 * workspace. Copies are inserted as one source-ordered block at the start of
 * the target workspace, and the source is not changed.
 *
 * @param sourceWorkspaceId - Workspace containing the source notes
 * @param noteIds - Unique note ids to copy, or `null` for every source note
 * @param targetWorkspaceId - Workspace receiving the copies
 * @return Created copies in source display order or repository error
 */
export default async function (
  sourceWorkspaceId: DbWorkspace["id"],
  noteIds: readonly DbNote["id"][] | null,
  targetWorkspaceId: DbWorkspace["id"],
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
  const sourceNotesResult =
    await NotesRepository.getByWorkspaceId(sourceWorkspaceId);
  if (sourceNotesResult.error) {
    return {
      error: sourceNotesResult.error,
    };
  }

  const orderedSourceNotes = NotesHelper.sortByAfterId(sourceNotesResult.data);
  const requestedIds = noteIds === null ? null : new Set(noteIds);
  const originals =
    requestedIds === null
      ? orderedSourceNotes
      : orderedSourceNotes.filter((note) => requestedIds.has(note.id));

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

  const targetNotesResult =
    await NotesRepository.getByWorkspaceId(targetWorkspaceId);
  if (targetNotesResult.error) {
    return {
      error: targetNotesResult.error,
    };
  }

  const [previousFirstNote] = NotesHelper.sortByAfterId(targetNotesResult.data);
  const preparedToCreate = await __prepareToCreate(
    originals.map((original) => ({
      afterId: null,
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
      workspaceId: targetWorkspaceId,
    })),
  );

  if (preparedToCreate.length !== originals.length) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  for (const [index, copy] of preparedToCreate.entries()) {
    copy.afterId = preparedToCreate[index - 1]?.id ?? null;
  }

  const lastCopy = preparedToCreate.at(-1);
  if (!lastCopy) {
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
      if (previousFirstNote) {
        await NotesRepository.runSetAfterIdByIdTransaction(
          tx,
          previousFirstNote.id,
          lastCopy.id,
          lastCopy.updatedAt,
        );
      }

      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        targetWorkspaceId,
        lastCopy.updatedAt,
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
