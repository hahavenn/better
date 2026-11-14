import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import moveMany from "./__moveMany.js";

/**
 * Move a note with its items to another space.
 *
 * @description
 * Preserves note and value identity, places the note at the target head, and
 * touches the source and target spaces with one operation timestamp.
 *
 * @param noteId - Note id to move
 * @param sourceSpaceId - Current space id
 * @param targetSpaceId - Destination space id
 *
 * @return Moved full note or repository/service error
 */
export default async function (
  noteId: NoteBaseWithItems["id"],
  sourceSpaceId: DbSpace["id"],
  targetSpaceId: DbSpace["id"],
): Promise<
  | {
      data: NoteBaseWithItems;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const moveResult = await moveMany(
    sourceSpaceId,
    [
      noteId,
    ],
    targetSpaceId,
  );
  if (moveResult.error) {
    return {
      error: moveResult.error,
    };
  }

  const moved = moveResult.data[0];
  if (!moved) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  return {
    data: {
      ...moved,
    },
  };
}
