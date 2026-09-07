import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";
import type { NoteValueDataToUpdate } from "~~/shared/types/workspaces/values/notes/values/notesValues.js";

import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

export default async function (
  noteId: DbNoteValue["id"],
  toUpdate: NoteValueDataToUpdate,
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: {
        success: true;
      };
      error?: never;
    }
> {
  return await NotesValuesRepository.updateById(noteId, toUpdate);
}
