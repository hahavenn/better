import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import NotesValuesService from "./values/notesValues/index.js";

/**
 * Move a note with its values to another workspace.
 *
 * @description
 * Preserves note and value identity, places the note at the target head, and
 * touches the source and target workspaces with one operation timestamp.
 *
 * @param noteId - Note id to move
 * @param sourceWorkspaceId - Current workspace id
 * @param targetWorkspaceId - Destination workspace id
 * @return Moved full note or repository/service error
 */
export default async function (
  noteId: DbNoteWithValues["id"],
  sourceWorkspaceId: DbWorkspace["id"],
  targetWorkspaceId: DbWorkspace["id"],
): Promise<
  | {
      data: DbNoteWithValues;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const valuesResult = await NotesValuesService.getByNoteId(noteId);
  if (valuesResult.error) {
    return {
      error: valuesResult.error,
    };
  }

  const updatedAt = new Date().toISOString();
  const moveResult = await NotesRepository.move(
    noteId,
    targetWorkspaceId,
    updatedAt,
    async (tx) => {
      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        sourceWorkspaceId,
        updatedAt,
      );
      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        targetWorkspaceId,
        updatedAt,
      );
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
    data: {
      ...moveResult.data,
      values: valuesResult.data,
    },
  };
}
