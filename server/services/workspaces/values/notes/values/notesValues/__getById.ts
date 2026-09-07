import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.ts";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

export default async function (
  noteId: DbNote["id"],
  toReturn?: Parameters<typeof NotesValuesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: Partial<DbNoteValue> | undefined;
      error?: never;
    }
> {
  return await (toReturn
    ? NotesValuesRepository.getById(noteId, toReturn)
    : NotesValuesRepository.getById(noteId));
}
