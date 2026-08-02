import z from "zod";

import NoteValueBaseSchema from "./_";

const NoteValueToCreateSchema = NoteValueBaseSchema.extend({
  id: z.null("Id of notes value to create must be null"),
  tempId: z.string().optional(),
});
export default NoteValueToCreateSchema;
