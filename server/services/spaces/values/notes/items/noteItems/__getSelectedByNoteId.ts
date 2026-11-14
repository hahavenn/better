import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/**
 * Read a strict selected subset in note display order.
 */
export default async function (
  noteId: DbNoteItem["noteId"],
  noteItemIds: readonly DbNoteItem["id"][],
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
  const result = await NoteItemsRepository.getByNoteId(noteId);
  if (result.error) {
    return {
      error: result.error,
    };
  }

  const requestedIds = new Set(noteItemIds);
  const selected = result.data.filter((item) => requestedIds.has(item.id));
  if (selected.length !== requestedIds.size) {
    return {
      error: CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Note item not found",
      }),
    };
  }

  return {
    data: selected,
  };
}
