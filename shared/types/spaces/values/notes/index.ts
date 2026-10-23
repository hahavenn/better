import type z from "zod";

import type NoteBaseSchema from "~~/shared/schemas/spaces/values/notes/_.js";
import type NoteBaseWithValuesSchema from "~~/shared/schemas/spaces/values/notes/_withValues.js";
import type NoteDataToCopyManySchema from "~~/shared/schemas/spaces/values/notes/toCopyMany.js";
import type NoteToCreateSchema from "~~/shared/schemas/spaces/values/notes/toCreate.js";
import type NoteIdsToDeleteSchema from "~~/shared/schemas/spaces/values/notes/toDelete.js";
import type NoteIdsToDuplicateSchema from "~~/shared/schemas/spaces/values/notes/toDuplicate.js";
import type NoteDataToMoveManySchema from "~~/shared/schemas/spaces/values/notes/toMoveMany.js";
import type NoteDataToSetChecklistManySchema from "~~/shared/schemas/spaces/values/notes/toSetChecklistMany.js";
import type NoteToTargetSpaceSchema from "~~/shared/schemas/spaces/values/notes/toTargetSpace.js";
import type NoteToUpdateSchema from "~~/shared/schemas/spaces/values/notes/toUpdate.js";

export type NoteDataToCreate = z.output<typeof NoteToCreateSchema>;

export type NoteDataToCopyMany = z.output<typeof NoteDataToCopyManySchema>;

export type NoteIdsToDelete = z.output<typeof NoteIdsToDeleteSchema>;

export type NoteIdsToDuplicate = z.output<typeof NoteIdsToDuplicateSchema>;

export type NoteBase = z.output<typeof NoteBaseSchema>;

export type NoteBaseWithValues = z.output<typeof NoteBaseWithValuesSchema>;

export type NoteDataToCopy = z.output<typeof NoteToTargetSpaceSchema>;

export type NoteDataToMove = z.output<typeof NoteToTargetSpaceSchema>;

export type NoteDataToMoveMany = z.output<typeof NoteDataToMoveManySchema>;

export type NoteDataToSetChecklistMany = z.output<
  typeof NoteDataToSetChecklistManySchema
>;

export type NoteDataToUpdate = z.output<typeof NoteToUpdateSchema>;

/**
 * Creation of notes with results
 */
export type NotesCreationResult = {
  success: {
    id: z.infer<typeof NoteBaseSchema>["id"];
    tempId: z.infer<typeof NoteToCreateSchema>["tempId"];
  }[];
};
