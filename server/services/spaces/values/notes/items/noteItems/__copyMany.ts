import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

import __getSelectedByNoteId from "./__getSelectedByNoteId.js";
import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Copy selected note items to another note atomically.
 */
export default async function (
  sourceNoteId: DbNote["id"],
  noteItemIds: readonly DbNoteItem["id"][],
  targetNoteId: DbNote["id"],
  targetSpaceId: DbSpace["id"],
): Promise<
  | {
      data: NoteItemBase[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const [sourceResult, targetResult] = await Promise.all([
    __getSelectedByNoteId(sourceNoteId, noteItemIds),
    NotesRepository.getById(targetNoteId, [
      "canBeComplete",
    ]),
  ]);
  if (sourceResult.error) {
    return {
      error: sourceResult.error,
    };
  }
  if (targetResult.error) {
    return {
      error: targetResult.error,
    };
  }
  if (!targetResult.data) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      }),
    };
  }
  const targetNote = targetResult.data;

  const copies = __prepareToCreate(
    sourceResult.data.map((source) => ({
      complete: targetNote.canBeComplete ? source.complete : false,
      createdAt: null,
      noteId: targetNoteId,
      type: source.type,
      updatedAt: null,
      file: source.file,
      fileId: source.fileId,
      value: source.value,
    })),
  );
  const updatedAt = copies.at(-1)?.updatedAt;
  if (!updatedAt) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const createResult = await NoteItemsRepository.create(copies, async (tx) => {
    await NotesRepository.runTouchByIdsTransaction(
      tx,
      [
        targetNoteId,
      ],
      updatedAt,
    );
    await SpacesRepository.runTouchByIdTransaction(
      tx,
      targetSpaceId,
      updatedAt,
    );
  });
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }

  return {
    data: createResult.data,
  };
}
