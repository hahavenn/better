import type z from "zod";

import type NoteItemBaseSchema from "~~/shared/schemas/spaces/values/notes/items/_.js";
import type NoteItemToCopySchema from "~~/shared/schemas/spaces/values/notes/items/toCopy.js";
import type NoteItemsToCopyManySchema from "~~/shared/schemas/spaces/values/notes/items/toCopyMany.js";
import type NoteItemToCreateSchema from "~~/shared/schemas/spaces/values/notes/items/toCreate.js";
import type NoteItemsToDeleteManySchema from "~~/shared/schemas/spaces/values/notes/items/toDeleteMany.js";
import type NoteItemsToDuplicateManySchema from "~~/shared/schemas/spaces/values/notes/items/toDuplicateMany.js";
import type NoteItemToMoveSchema from "~~/shared/schemas/spaces/values/notes/items/toMove.js";
import type NoteItemsToMoveManySchema from "~~/shared/schemas/spaces/values/notes/items/toMoveMany.js";
import type NoteItemToUpdateSchema from "~~/shared/schemas/spaces/values/notes/items/toUpdate.js";

export type NoteItemDataToCopy = z.output<typeof NoteItemToCopySchema>;

export type NoteItemDataToCopyMany = z.output<typeof NoteItemsToCopyManySchema>;

export type NoteItemDataToCreate = z.output<typeof NoteItemToCreateSchema>;

export type NoteItemDataToMove = z.output<typeof NoteItemToMoveSchema>;

export type NoteItemDataToMoveMany = z.output<typeof NoteItemsToMoveManySchema>;

export type NoteItemIdsToDelete = z.output<typeof NoteItemsToDeleteManySchema>;

export type NoteItemIdsToDuplicate = z.output<
  typeof NoteItemsToDuplicateManySchema
>;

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
