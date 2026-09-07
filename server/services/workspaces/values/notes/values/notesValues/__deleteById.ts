import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

export default async function (id: DbNoteValue["id"]): Promise<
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
  return await NotesValuesRepository.deleteById(id);
}
