import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import SharedNotesHelper from "~~/shared/helpers/workspaces/values/notes/index.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import __getById from "./__getById.js";
import __prepareToCreate from "./__prepareToCreate.js";
import NotesValuesService from "./values/notesValues/index.js";

/**
 * Copy a note with its values into another workspace.
 *
 * @description
 * Reads authoritative source data, creates a copy as the first note of the
 * target workspace, re-links the previous first note, and touches the target
 * workspace inside the same transaction. The source is not changed.
 *
 * @param noteId - Source note id
 * @param targetWorkspaceId - Target notes workspace id
 * @return Created copy or repository error
 */
export default async function (
  noteId: DbNoteWithValues["id"],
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
  const sourceResult = await __getById(noteId);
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

  const sourceValuesResult = await NotesValuesService.getByNoteId(noteId);
  if (sourceValuesResult.error) {
    return {
      error: sourceValuesResult.error,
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
  const preparedToCreate = await __prepareToCreate([
    {
      afterId: null,
      canBeComplete: source.canBeComplete,
      createdAt: null,
      name: source.name,
      updatedAt: null,
      values: sourceValuesResult.data.map((value) => ({
        complete: value.complete,
        createdAt: null,
        type: value.type,
        updatedAt: null,
        value: value.value,
      })),
      workspaceId: targetWorkspaceId,
    },
  ]);

  const copy = preparedToCreate[0];
  if (!copy) {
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
          copy.id,
          copy.updatedAt,
        );
      }

      await WorkspacesRepository.runTouchByIdTransaction(
        tx,
        targetWorkspaceId,
        copy.updatedAt,
      );
    },
  );
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }

  return {
    data: copy,
  };
}
