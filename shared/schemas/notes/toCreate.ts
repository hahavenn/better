import z from "zod";

import NoteBaseSchema from "./_";
import NoteValueToCreateSchema from "./values/toCreate";

const NoteToCreateSchema = z.strictObject({
  ...NoteBaseSchema.shape,
  id: z.null("Id of note to create must be null"),

  tempId: z.string().optional(),

  values: z.array(
    z.strictObject({
      ...NoteValueToCreateSchema.shape,
      noteId: z.null("NoteId of note to create must be null"),
    }),
    {
      error: "Note's values must be NotesValues to create",
    },
  ),
});
export default NoteToCreateSchema;
