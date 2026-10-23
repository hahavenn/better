import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/spaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";
import NotesValuesRepository from "~~/server/repositories/spaces/values/notes/values/notesValues/index.js";

import __getById from "./__getById.js";
import __prepareToCreate from "./__prepareToCreate.js";

/**
 * Copy a note value to another note.
 *
 * @param noteValueId - Source value id
 * @param targetNoteId - Destination note id
 * @param targetSpaceId - Destination space id
 * @return Created copy or repository error
 */
export default async function (
  noteValueId: DbNoteValue["id"],
  targetNoteId: DbNote["id"],
  targetSpaceId: DbSpace["id"],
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
  const [sourceResult, targetResult] = await Promise.all([
    __getById(noteValueId),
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

  const source = sourceResult.data;
  const target = targetResult.data;
  if (!(source && target)) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const [copy] = __prepareToCreate([
    {
      complete: target.canBeComplete ? source.complete : false,
      createdAt: null,
      noteId: targetNoteId,
      type: source.type,
      updatedAt: null,
      value: source.value,
    },
  ]);
  if (!copy) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const createResult = await NotesValuesRepository.create(
    [
      copy,
    ],
    async (tx) => {
      await NotesRepository.runTouchByIdsTransaction(
        tx,
        [
          targetNoteId,
        ],
        copy.updatedAt,
      );
      await SpacesRepository.runTouchByIdTransaction(
        tx,
        targetSpaceId,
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
