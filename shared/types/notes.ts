import type z from "zod";

import type NoteBaseSchema from "../schemas/notes/_.js";
import type NoteToCreateSchema from "../schemas/notes/toCreate.js";
import type NoteToUpdateSchema from "../schemas/notes/toUpdate.js";

export type NoteDataToCreate = z.output<typeof NoteToCreateSchema>;

export type NoteBase = z.output<typeof NoteBaseSchema>;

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
