import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/spaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import NotesValuesRepository from "~~/server/repositories/spaces/values/notes/values/notesValues/index.js";

/**
 * Get all note values of the note by noteId
 */
export default async function (noteId: DbNote["id"]): Promise<
  | {
      data: DbNoteValue[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  return await NotesValuesRepository.getByNoteId(noteId);
}
