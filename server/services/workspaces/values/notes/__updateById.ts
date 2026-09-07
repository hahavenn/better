import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";
import type { NoteDataToUpdate } from "~~/shared/types/workspaces/values/notes/index.js";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

export default async function (
  noteId: DbNote["id"],
  toUpdate: NoteDataToUpdate,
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
  return await NotesRepository.updateById(noteId, toUpdate);
}
