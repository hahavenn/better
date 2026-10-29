import type z from "zod";

import type NoteItemBaseSchema from "~~/shared/schemas/spaces/values/notes/items/_.js";
import type NoteItemToCopySchema from "~~/shared/schemas/spaces/values/notes/items/toCopy.js";
import type NoteItemToCreateSchema from "~~/shared/schemas/spaces/values/notes/items/toCreate.js";
import type NoteItemToMoveSchema from "~~/shared/schemas/spaces/values/notes/items/toMove.js";
import type NoteItemToUpdateSchema from "~~/shared/schemas/spaces/values/notes/items/toUpdate.js";

export type NoteItemDataToCopy = z.output<typeof NoteItemToCopySchema>;

export type NoteItemDataToCreate = z.output<typeof NoteItemToCreateSchema>;

export type NoteItemDataToMove = z.output<typeof NoteItemToMoveSchema>;

export type NoteItemBase = z.output<typeof NoteItemBaseSchema>;

export type NoteItemDataToUpdate = z.output<typeof NoteItemToUpdateSchema>;

/**
 * Creation of note items with results
 */
export type NoteItemsCreationResult = {
  success: {
    id: z.infer<typeof NoteItemBaseSchema>["id"];
    tempId: z.infer<typeof NoteItemToCreateSchema>["tempId"];
  }[];
};
