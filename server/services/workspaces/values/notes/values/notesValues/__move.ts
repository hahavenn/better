import { v4 } from "uuid";

import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

import __getById from "./__getById.js";

/**
 * Move a note value to an existing note or create an untitled target note.
 *
 * @param noteValueId - Source value id
 * @param sourceWorkspaceId - Source workspace id
 * @param targetWorkspaceId - Destination workspace id
 * @param targetNoteId - Destination note id, or `null` to create one
 * @return Moved value or repository error
 */
export default async function (
  noteValueId: DbNoteValue["id"],
  sourceWorkspaceId: DbWorkspace["id"],
  targetWorkspaceId: DbWorkspace["id"],
  targetNoteId: DbNoteValue["noteId"] | null,
): Promise<
  | {
      data: DbNoteValue;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const sourceResult = await __getById(noteValueId);
  if (sourceResult.error) {
    return {
      error: sourceResult.error,
    };
  }
  const source = sourceResult.data;
  if (!source) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const updatedAt = new Date().toISOString();

  if (targetNoteId) {
    const targetResult = await NotesRepository.getById(targetNoteId, [
      "canBeComplete",
    ]);
    if (targetResult.error) {
      return {
        error: targetResult.error,
      };
    }
    const target = targetResult.data;
    if (!target) {
      return {
        error: CustomError.create({
          code: CustomError.codes.FATAL,
          message: "Fatal",
        }),
      };
    }

    const moveResult = await NotesValuesRepository.move(
      noteValueId,
      targetNoteId,
      target.canBeComplete ? source.complete : false,
      updatedAt,
      async (tx) => {
        await NotesRepository.runTouchByIdsTransaction(
          tx,
          [
            source.noteId,
            targetNoteId,
          ],
          updatedAt,
        );
        await WorkspacesRepository.runTouchByIdTransaction(
          tx,
          sourceWorkspaceId,
          updatedAt,
        );
        if (targetWorkspaceId !== sourceWorkspaceId) {
          await WorkspacesRepository.runTouchByIdTransaction(
            tx,
            targetWorkspaceId,
            updatedAt,
          );
        }
      },
    );
    if (moveResult.error) {
      return {
        error: moveResult.error,
      };
    }
    if (!moveResult.data) {
      return {
        error: CustomError.create({
          code: CustomError.codes.FATAL,
          message: "Fatal",
        }),
      };
    }

    return {
      data: moveResult.data,
    };
  }

  const targetNotesResult =
    await NotesRepository.getByWorkspaceId(targetWorkspaceId);
  if (targetNotesResult.error) {
    return {
      error: targetNotesResult.error,
    };
  }
  const [previousFirstNote] = SharedNotesHelper.sortByAfterId(
    targetNotesResult.data,
  );
  const createdNoteId = v4();
  const createdNote: DbNoteWithValues = {
    id: createdNoteId,
    name: null,
    canBeComplete: false,
    workspaceId: targetWorkspaceId,
    afterId: null,
    createdAt: updatedAt,
    updatedAt,
    values: [],
  };
  let moved: DbNoteValue | undefined;
  const createResult = await NotesRepository.create(
    [
      createdNote,
    ],
    async (tx) => {
      moved = await NotesValuesRepository.runMoveTransaction(
        tx,
        noteValueId,
        createdNoteId,
        false,
        updatedAt,
      );
      if (!moved) {
        throw CustomError.create({
          code: CustomError.codes.FATAL,
          message: "Fatal",
        });
      }
      if (previousFirstNote) {
        await NotesRepository.runSetAfterIdByIdTransaction(
          tx,
          previousFirstNote.id,
          createdNoteId,
          updatedAt,
        );
      }
      await NotesRepository.runTouchByIdsTransaction(
        tx,
        [
          source.noteId,
        ],
        updatedAt,
      );
      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        sourceWorkspaceId,
        updatedAt,
      );
      if (targetWorkspaceId !== sourceWorkspaceId) {
        await WorkspacesRepository.runTouchByIdTransaction(
          tx,
          targetWorkspaceId,
          updatedAt,
        );
      }
    },
  );
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }
  if (!moved) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  return {
    data: moved,
  };
}
