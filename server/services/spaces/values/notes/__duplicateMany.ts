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
 * Duplicate selected notes or every note in a space atomically.
 *
 * @description
 * A `null` id list is the explicit internal representation of duplicate-all.
 * Selected duplication is strict: every requested id must belong to the
 * space. Targets are processed in display order, and every copy is placed
 * immediately before its original within the creation transaction.
 *
 * @param spaceId - Space whose notes may be duplicated
 * @param noteIds - Unique note ids to duplicate, or `null` for every note
 *
 * @return created duplicates in source display order or repository error
 */
export default async function (
  spaceId: DbSpace["id"],
  noteIds: readonly DbNote["id"][] | null,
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
  const spaceNotesResult = await NotesRepository.getBySpaceId(spaceId);
  if (spaceNotesResult.error) {
    return {
      error: spaceNotesResult.error,
    };
  }

  const orderedNotes = NotesHelper.sortByAfterId(spaceNotesResult.data);
  const requestedIds = noteIds === null ? null : new Set(noteIds);
  const originals =
    requestedIds === null
      ? orderedNotes
      : orderedNotes.filter((note) => requestedIds.has(note.id));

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

  const existingNoteIds = new Set(spaceNotesResult.data.map((note) => note.id));
  const displayPredecessors = new Map(
    orderedNotes.map((note, index) => [
      note.id,
      orderedNotes[index - 1]?.id ?? null,
    ]),
  );
  const preparedToCreate = await __prepareToCreate(
    originals.map((original) => ({
      afterId: displayPredecessors.get(original.id) ?? null,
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
      spaceId: original.spaceId,
    })),
    {
      existingNoteIds,
    },
  );

  const operationUpdatedAt = preparedToCreate.at(-1)?.updatedAt;
  if (!operationUpdatedAt || preparedToCreate.length !== originals.length) {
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
      for (const [index, original] of originals.entries()) {
        const duplicate = preparedToCreate[index];
        if (!duplicate) {
          throw CustomError.create({
            code: CustomError.codes.FATAL,
            message: "Fatal",
          });
        }

        // biome-ignore lint/performance/noAwaitInLoops: every re-link belongs to this transaction and must finish before commit
        await NotesRepository.runSetAfterIdByIdTransaction(
          tx,
          original.id,
          duplicate.id,
          operationUpdatedAt,
        );
      }

      await SpacesRepository.runTouchByIdTransaction(
        tx,
        spaceId,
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
    data: createResult.data,
  };
}
