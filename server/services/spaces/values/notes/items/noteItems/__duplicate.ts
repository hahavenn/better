import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import __create from "./__create.js";
import __getById from "./__getById.js";

/**
 * Duplicate note item by id in the same note of the same space
 *
 * @description
 * The copy fully repeats the original (`value`, `type`, `complete`,
 * `noteId`), but gets a fresh `id` and fresh server-generated timestamps
 * (so it goes last in the note's display order). The creation cascades
 * `updatedAt` up the hierarchy — the parent note and space get the
 * same timestamp as the created copy
 *
 * @param noteItemId - id of note item to duplicate
 * @param spaceId - id of space the note belongs to
 *
 * @return created duplicate or repository error
 */
export default async function (
  noteItemId: DbNoteItem["id"],
  spaceId: DbSpace["id"],
): Promise<
  | {
      data: NoteItemBase;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const originalResult = await __getById(noteItemId);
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
        file: original.file,
        fileId: original.fileId,
        value: original.value,
      },
    ],
    spaceId,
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
