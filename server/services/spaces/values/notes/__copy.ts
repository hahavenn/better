import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbNoteWithValues } from "~~/server/types/spaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import copyMany from "./__copyMany.js";

/**
 * Copy a note with its values into another space.
 *
 * @description
 * Delegates to the atomic multi-copy operation while retaining the existing
 * single-object result contract.
 *
 * @param noteId - Source note id
 * @param sourceSpaceId - Space containing the source note
 * @param targetSpaceId - Target notes space id
 * @return Created copy or repository error
 */
export default async function (
  noteId: DbNoteWithValues["id"],
  sourceSpaceId: DbSpace["id"],
  targetSpaceId: DbSpace["id"],
): Promise<
  | {
      data: DbNoteWithValues;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const result = await copyMany(
    sourceSpaceId,
    [
      noteId,
    ],
    targetSpaceId,
  );
  if (result.error) {
    return {
      error:
        result.error.code === CustomError.codes.NOT_FOUND
          ? CustomError.create({
              code: CustomError.codes.FATAL,
              message: "Fatal",
            })
          : result.error,
    };
  }

  const copy = result.data[0];
  if (!copy) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  return {
    data: copy,
  };
}
