import z from "zod";

import NoteValueBaseSchema from "./_";

const NoteValueToCreateSchema = z.strictObject({
  ...NoteValueBaseSchema.shape,
  id: z.null("Id of notes value to create must be null"),
});
export default NoteValueToCreateSchema;
