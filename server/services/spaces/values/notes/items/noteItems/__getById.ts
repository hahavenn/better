import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.ts";
import type { NoteItemBase } from "~~/shared/types/spaces/values/notes/items/noteItems.js";

import NoteItemsRepository from "~~/server/repositories/spaces/values/notes/items/noteItems/index.js";

export default async function (id: DbNoteItem["id"]): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: NoteItemBase | undefined;
      error?: never;
    }
>;
export default async function (
  id: DbNoteItem["id"],
  toReturn: Parameters<typeof NoteItemsRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: Partial<DbNoteItem> | undefined;
      error?: never;
    }
>;
export default async function (
  id: DbNoteItem["id"],
  toReturn?: Parameters<typeof NoteItemsRepository.getById>[1],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: NoteItemBase | Partial<DbNoteItem> | undefined;
      error?: never;
    }
> {
  return await (toReturn
    ? NoteItemsRepository.getById(id, toReturn)
    : NoteItemsRepository.getById(id));
}
