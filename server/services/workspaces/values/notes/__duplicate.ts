import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

import __getById from "./__getById.js";
import __prepareToCreate from "./__prepareToCreate.js";
import NotesValuesService from "./values/notesValues/index.js";

/**
 * Duplicate note by id in the same workspace
 *
 * @description
 * The copy fully repeats the original (`name`, `canBeComplete`, `values`
 * with their `complete` states), but gets a fresh `id` and fresh
 * server-generated timestamps. The copy is placed immediately before the
 * original (`afterId` chain: the copy takes the original's `afterId`, the
 * original is re-linked to follow the copy) — both updates run within the
 * same transaction as the creation, so the list is never left in a partial
 * state. The creation cascades `updatedAt` up the hierarchy — the parent
 * workspace gets the same timestamp as the created copy
 *
 * @param noteId - id of note to duplicate
 * @param workspaceId - id of workspace the note belongs to
 *
 * @return created duplicate (with its values) or repository error
 */
export default async function (
  noteId: DbNoteWithValues["id"],
  workspaceId: DbWorkspace["id"],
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
  const originalResult = await __getById(noteId);
  if (originalResult.error) {
    return {
      error: originalResult.error,
    };
  }

  const original = originalResult.data;
  if (!original) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const originalValuesResult = await NotesValuesService.getByNoteId(noteId);
  if (originalValuesResult.error) {
    return {
      error: originalValuesResult.error,
    };
  }

  // The copy takes the original's place in the `afterId` chain (goes right
  // before it); the original is re-linked to follow the copy within the
  // creation transaction below
  const preparedToCreate = await __prepareToCreate([
    {
      afterId: original.afterId,
      canBeComplete: original.canBeComplete,
      createdAt: null,
      name: original.name,
      updatedAt: null,
      values: originalValuesResult.data.map((v) => ({
        complete: v.complete,
        createdAt: null,
        type: v.type,
        updatedAt: null,
        value: v.value,
      })),
      workspaceId: original.workspaceId,
    },
  ]);

  const duplicate = preparedToCreate[0];
  if (!duplicate) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const operationUpdatedAt = duplicate.updatedAt;

  const createResult = await NotesRepository.create(
    preparedToCreate,
    async (tx) => {
      await NotesRepository.runSetAfterIdByIdTransaction(
        tx,
        original.id,
        duplicate.id,
        operationUpdatedAt,
      );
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
    data: duplicate,
  };
}
