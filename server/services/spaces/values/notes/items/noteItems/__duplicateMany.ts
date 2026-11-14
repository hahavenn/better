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
 * Duplicate selected note items in their source note atomically.
 */
export default async function (
  spaceId: DbSpace["id"],
  noteId: DbNote["id"],
  noteItemIds: readonly DbNoteItem["id"][],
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
  const sourceResult = await __getSelectedByNoteId(noteId, noteItemIds);
  if (sourceResult.error) {
    return {
      error: sourceResult.error,
    };
  }

  const duplicates = __prepareToCreate(
    sourceResult.data.map((source) => ({
      complete: source.complete,
      createdAt: null,
      noteId,
      type: source.type,
      updatedAt: null,
      file: source.file,
      fileId: source.fileId,
      value: source.value,
    })),
  );
  const updatedAt = duplicates.at(-1)?.updatedAt;
  if (!updatedAt) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const createResult = await NoteItemsRepository.create(
    duplicates,
    async (tx) => {
      await NotesRepository.runTouchByIdsTransaction(
        tx,
        [
          noteId,
        ],
        updatedAt,
      );
      await SpacesRepository.runTouchByIdTransaction(tx, spaceId, updatedAt);
    },
  );
  if (createResult.error) {
    return {
      error: createResult.error,
    };
  }

  return {
    data: createResult.data,
  };
}
