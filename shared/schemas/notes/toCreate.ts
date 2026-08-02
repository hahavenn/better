import z from "zod";

import NoteBaseSchema from "./_";
import NoteValueToCreateSchema from "./values/toCreate";

const NoteToCreateSchema = NoteBaseSchema.extend({
  id: z.null("Id of note to create must be null"),

  tempId: z.string().optional(),

  values: z.array(
    NoteValueToCreateSchema.extend({
      noteId: z.null(),
    }),
    {
      error: "Note's values must be NotesValues to create",
    },
  ),
});
export default NoteToCreateSchema;
