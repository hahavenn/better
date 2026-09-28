import type { DbNote } from "~~/server/types/workspaces/values/notes/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import NotesRepository from "~~/server/repositories/workspaces/values/notes/index.js";

export default async function (noteId: DbNote["id"]): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: DbNote | undefined;
      error?: never;
    }
>;
export default async function (
  noteId: DbNote["id"],
  toReturn: Parameters<typeof NotesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: Partial<DbNote> | undefined;
      error?: never;
    }
>;
export default async function (
  noteId: DbNote["id"],
  toReturn?: Parameters<typeof NotesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: DbNote | Partial<DbNote> | undefined;
      error?: never;
    }
> {
  return await (toReturn
    ? NotesRepository.getById(noteId, toReturn)
    : NotesRepository.getById(noteId));
}
