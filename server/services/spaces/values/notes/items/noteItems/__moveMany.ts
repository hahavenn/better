import { v4 } from "uuid";

import type { DbSpace } from "~~/server/types/spaces/index.js";
import type {
  DbNote,
  DbNoteWithItems,
} from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/**
 * Move selected note items to another note atomically.
 */
export default async function (
  sourceSpaceId: DbSpace["id"],
  sourceNoteId: DbNote["id"],
  noteItemIds: readonly DbNoteItem["id"][],
  targetSpaceId: DbSpace["id"],
  targetNoteId: DbNote["id"] | null,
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
    if (!targetResult.data) {
      return {
        error: CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "Note not found",
        }),
      };
    }

    return await NoteItemsRepository.moveMany(
      sourceNoteId,
      noteItemIds,
      targetNoteId,
      !targetResult.data.canBeComplete,
      updatedAt,
      async (tx) => {
        await NotesRepository.runTouchByIdsTransaction(
          tx,
          [
            sourceNoteId,
            targetNoteId,
          ],
          updatedAt,
        );
        await SpacesRepository.runTouchByIdTransaction(
          tx,
          sourceSpaceId,
          updatedAt,
        );
        if (targetSpaceId !== sourceSpaceId) {
          await SpacesRepository.runTouchByIdTransaction(
            tx,
            targetSpaceId,
            updatedAt,
          );
        }
      },
    );
  }

  const targetNotesResult = await NotesRepository.getBySpaceId(targetSpaceId);
  if (targetNotesResult.error) {
    return {
      error: targetNotesResult.error,
    };
  }
  const [previousFirstNote] = SharedNotesHelper.sortByAfterId(
    targetNotesResult.data,
  );
  const createdNoteId = v4();
  const createdNote: DbNoteWithItems = {
    id: createdNoteId,
    name: null,
    canBeComplete: false,
    palette: null,
    spaceId: targetSpaceId,
    afterId: null,
    createdAt: updatedAt,
    updatedAt,
    items: [],
  };
  let moved: NoteItemBase[] | undefined;
  const createResult = await NotesRepository.create(
    [
      createdNote,
    ],
    async (tx) => {
      moved = await NoteItemsRepository.runMoveManyTransaction(
        tx,
        sourceNoteId,
        noteItemIds,
        createdNoteId,
        true,
        updatedAt,
      );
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
          sourceNoteId,
        ],
        updatedAt,
      );
      await SpacesRepository.runTouchByIdTransaction(
        tx,
        sourceSpaceId,
        updatedAt,
      );
      if (targetSpaceId !== sourceSpaceId) {
        await SpacesRepository.runTouchByIdTransaction(
          tx,
          targetSpaceId,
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
