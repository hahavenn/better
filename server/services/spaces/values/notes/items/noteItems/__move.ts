import { v4 } from "uuid";

import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNoteWithItems } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import SharedNotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

import __getById from "./__getById.js";

/**
 * Move a note item to an existing note or create an untitled target note.
 *
 * @param noteItemId - Source value id
 * @param sourceSpaceId - Source space id
 * @param targetSpaceId - Destination space id
 * @param targetNoteId - Destination note id, or `null` to create one
 *
 * @return Moved value or repository error
 */
export default async function (
  noteItemId: DbNoteItem["id"],
  sourceSpaceId: DbSpace["id"],
  targetSpaceId: DbSpace["id"],
  targetNoteId: DbNoteItem["noteId"] | null,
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
  const sourceResult = await __getById(noteItemId);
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

    const moveResult = await NoteItemsRepository.move(
      noteItemId,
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
  let moved: NoteItemBase | undefined;
  const createResult = await NotesRepository.create(
    [
      createdNote,
    ],
    async (tx) => {
      moved = await NoteItemsRepository.runMoveTransaction(
        tx,
        noteItemId,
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
