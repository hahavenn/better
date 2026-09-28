import type { DbNoteValue } from "~~/server/types/workspaces/values/notes/values/notesValues.ts";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";

import NotesValuesRepository from "~~/server/repositories/workspaces/values/notes/values/notesValues/index.js";

export default async function (id: DbNoteValue["id"]): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: DbNoteValue | undefined;
      error?: never;
    }
>;
export default async function (
  id: DbNoteValue["id"],
  toReturn: Parameters<typeof NotesValuesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: Partial<DbNoteValue> | undefined;
      error?: never;
    }
>;
export default async function (
  id: DbNoteValue["id"],
  toReturn?: Parameters<typeof NotesValuesRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: DbNoteValue | Partial<DbNoteValue> | undefined;
      error?: never;
    }
> {
  return await (toReturn
    ? NotesValuesRepository.getById(id, toReturn)
    : NotesValuesRepository.getById(id));
}
