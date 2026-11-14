import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteBaseWithItems } from "~~/shared/types/spaces/values/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicateMany from "./__duplicateMany.js";

/**
 * Duplicate note by id in the same space
 *
 * @description
 * The copy fully repeats the original (`name`, `canBeComplete`, `values`
 * with their `complete` states), but gets a fresh `id` and fresh
 * server-generated timestamps. The copy is placed immediately before the
 * original (`afterId` chain: the copy takes the original's `afterId`, the
 * original is re-linked to follow the copy) — both updates run within the
 * same transaction as the creation, so the list is never left in a partial
 * state. The creation cascades `updatedAt` up the hierarchy — the parent
 * space gets the same timestamp as the created copy
 *
 * @param noteId - id of note to duplicate
 * @param spaceId - id of space the note belongs to
 *
 * @return created duplicate (with its items) or repository error
 */
export default async function (
  noteId: NoteBaseWithItems["id"],
  spaceId: DbSpace["id"],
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
  const duplicateManyResult = await duplicateMany(spaceId, [
    noteId,
  ]);
  if (duplicateManyResult.error) {
    return {
      error:
        duplicateManyResult.error.code === CustomError.codes.NOT_FOUND
          ? CustomError.create({
              code: CustomError.codes.FATAL,
              message: "Fatal",
            })
          : duplicateManyResult.error,
    };
  }

  const duplicate = duplicateManyResult.data[0];
  if (!duplicate) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  return {
    data: duplicate,
  };
}
