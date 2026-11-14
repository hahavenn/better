import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import SpacesRepository from "~~/server/repositories/spaces/index.js";
import NotesRepository from "~~/server/repositories/spaces/values/notes/index.js";

/**
 * Move selected notes or every note to another space atomically.
 *
 * @param sourceSpaceId - Space currently containing the notes
 * @param noteIds - Unique selected ids, or `null` for every source note
 * @param targetSpaceId - Space receiving the notes
 *
 * @return Moved full notes in source display order or repository error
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
  const updatedAt = new Date().toISOString();
  return await NotesRepository.moveMany(
    sourceSpaceId,
    noteIds,
    targetSpaceId,
    updatedAt,
    async (tx) => {
      await SpacesRepository.runTouchByIdTransaction(
        tx,
        sourceSpaceId,
        updatedAt,
      );
      await SpacesRepository.runTouchByIdTransaction(
        tx,
        targetSpaceId,
        updatedAt,
      );
    },
  );
}
