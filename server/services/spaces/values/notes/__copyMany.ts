import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";
import NotesHelper from "~~/shared/helpers/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";

import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Copy selected notes or every note into another space atomically.
 *
 * @description
 * A `null` id list is the explicit internal representation of copy-all.
 * Selected copying is strict: every requested id must belong to the source
 * space. Copies are inserted as one source-ordered block at the start of
 * the target space, and the source is not changed.
 *
 * @param sourceSpaceId - Space containing the source notes
 * @param noteIds - Unique note ids to copy, or `null` for every source note
 * @param targetSpaceId - Space receiving the copies
 *
 * @return Created copies in source display order or repository error
 */
export default async function (
  sourceSpaceId: DbSpace["id"],
  noteIds: readonly DbNote["id"][] | null,
  targetSpaceId: DbSpace["id"],
): Promise<
  | {
      data: NoteBaseWithItems[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const sourceNotesResult = await NotesRepository.getBySpaceId(sourceSpaceId);
  if (sourceNotesResult.error) {
    return {
      error: sourceNotesResult.error,
    };
  }

  const orderedSourceNotes = NotesHelper.sortByAfterId(sourceNotesResult.data);
  const requestedIds = noteIds === null ? null : new Set(noteIds);
  const originals =
    requestedIds === null
      ? orderedSourceNotes
      : orderedSourceNotes.filter((note) => requestedIds.has(note.id));

  if (requestedIds !== null && originals.length !== requestedIds.size) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Note not found",
      }),
    };
  }

  if (originals.length === 0) {
    return {
      data: [],
    };
  }

  const targetNotesResult = await NotesRepository.getBySpaceId(targetSpaceId);
  if (targetNotesResult.error) {
    return {
      error: targetNotesResult.error,
    };
  }

  const [previousFirstNote] = NotesHelper.sortByAfterId(targetNotesResult.data);
  const preparedToCreate = await __prepareToCreate(
    originals.map((original) => ({
      afterId: null,
      canBeComplete: original.canBeComplete,
      palette: original.palette,
      createdAt: null,
      name: original.name,
      updatedAt: null,
      items: original.items.map((item) => ({
        complete: item.complete,
        createdAt: null,
        type: item.type,
        updatedAt: null,
        file: item.file,
        fileId: item.fileId,
        value: item.value,
      })),
      spaceId: targetSpaceId,
    })),
  );

  if (preparedToCreate.length !== originals.length) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  for (const [index, copy] of preparedToCreate.entries()) {
    copy.afterId = preparedToCreate[index - 1]?.id ?? null;
  }

  const lastCopy = preparedToCreate.at(-1);
  if (!lastCopy) {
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
          lastCopy.id,
          lastCopy.updatedAt,
        );
      }

      await SpacesRepository.runTouchByIdTransaction(
        tx,
        targetSpaceId,
        lastCopy.updatedAt,
      );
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
