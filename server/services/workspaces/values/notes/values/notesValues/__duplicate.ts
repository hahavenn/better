import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import __create from "./__create.js";
import __getById from "./__getById.js";

/**
 * Duplicate note value by id in the same note of the same workspace
 *
 * @description
 * The copy fully repeats the original (`value`, `type`, `complete`,
 * `noteId`), but gets a fresh `id` and fresh server-generated timestamps
 * (so it goes last in the note's display order). The creation cascades
 * `updatedAt` up the hierarchy — the parent note and workspace get the
 * same timestamp as the created copy
 *
 * @param noteValueId - id of note value to duplicate
 * @param workspaceId - id of workspace the note belongs to
 *
 * @return created duplicate or repository error
 */
export default async function (
  noteValueId: DbNoteValue["id"],
  workspaceId: DbWorkspace["id"],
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
  const originalResult = await __getById(noteValueId);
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

  const createResult = await __create(
    [
      {
        complete: original.complete,
        createdAt: null,
        id: null,
        noteId: original.noteId,
        type: original.type,
        updatedAt: null,
        value: original.value,
      },
    ],
    workspaceId,
  );
  if ("error" in createResult) {
    return {
      error: createResult.error,
    };
  }

  const createdId = createResult.success[0]?.id;
  if (!createdId) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const createdResult = await __getById(createdId);
  if (createdResult.error) {
    return {
      error: createdResult.error,
    };
  }

  const created = createdResult.data;
  if (!created) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  return {
    data: created,
  };
}
