import type z from "zod";

import type NoteValueBaseSchema from "../schemas/notes/values/_.js";
import type NoteValueToCreateSchema from "../schemas/notes/values/toCreate.js";
import type NoteValueToUpdateSchema from "../schemas/notes/values/toUpdate.js";

export type NoteValueDataToCreate = z.output<typeof NoteValueToCreateSchema>;

/**
 * Creation of notes with results
 */
export type NotesValuesCreationResult = {
  success: {
    tempId: z.infer<typeof NoteValueToCreateSchema>["tempId"];
  }[];
  failed: {
    tempId: z.infer<typeof NoteValueToCreateSchema>["tempId"];
    reason: string;
  }[];
};

export type NoteValueBase = z.output<typeof NoteValueBaseSchema>;

export type NoteValueDataToUpdate = z.output<typeof NoteValueToUpdateSchema>;
