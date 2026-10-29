import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/**
 * Get all note items of the note by noteId
 */
export default async function (noteId: DbNote["id"]): Promise<
  | {
      data: DbNoteItem[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  return await NoteItemsRepository.getByNoteId(noteId);
}
