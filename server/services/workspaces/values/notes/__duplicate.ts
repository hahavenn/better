import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { DbNoteWithValues } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import duplicateMany from "./__duplicateMany.js";

/**
 * Duplicate note by id in the same workspace
 *
 * @description
 * The copy fully repeats the original (`name`, `canBeComplete`, `values`
 * with their `complete` states), but gets a fresh `id` and fresh
 * server-generated timestamps. The copy is placed immediately before the
 * original (`afterId` chain: the copy takes the original's `afterId`, the
 * original is re-linked to follow the copy) — both updates run within the
 * same transaction as the creation, so the list is never left in a partial
 * state. The creation cascades `updatedAt` up the hierarchy — the parent
 * workspace gets the same timestamp as the created copy
 *
 * @param noteId - id of note to duplicate
 * @param workspaceId - id of workspace the note belongs to
 *
 * @return created duplicate (with its values) or repository error
 */
export default async function (
  noteId: DbNoteWithValues["id"],
  workspaceId: DbWorkspace["id"],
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
  const duplicateManyResult = await duplicateMany(workspaceId, [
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
