import type z from "zod";

import type NoteValueBaseSchema from "~~/shared/schemas/workspaces/values/notes/values/_.js";
import type NoteValueToCreateSchema from "~~/shared/schemas/workspaces/values/notes/values/toCreate.js";
import type NoteValueToUpdateSchema from "~~/shared/schemas/workspaces/values/notes/values/toUpdate.js";

export type NoteValueDataToCreate = z.output<typeof NoteValueToCreateSchema>;

export type NoteValueBase = z.output<typeof NoteValueBaseSchema>;

export type NoteValueDataToUpdate = z.output<typeof NoteValueToUpdateSchema>;

/**
 * Creation of notes values with results
 */
export type NotesValuesCreationResult = {
  success: {
    id: z.infer<typeof NoteValueBaseSchema>["id"];
    tempId: z.infer<typeof NoteValueToCreateSchema>["tempId"];
  }[];
};
