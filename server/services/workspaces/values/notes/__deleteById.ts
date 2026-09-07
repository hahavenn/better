import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

export default async function (noteId: DbNote["id"]): Promise<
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
  return await NotesRepository.deleteById(noteId);
}
