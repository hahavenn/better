import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

/**
 * Get all note items of the note by noteId
 *
 * @param noteId - Parent note identifier
 *
 * @return Public items with metadata from files, or a repository error
 */
export default async function (noteId: DbNote["id"]): Promise<
  | {
      data: NoteItemBase[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  return await NoteItemsRepository.getByNoteId(noteId);
}
