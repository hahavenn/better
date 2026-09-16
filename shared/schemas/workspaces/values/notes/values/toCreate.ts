import z from "zod";

import NoteValueBaseSchema from "./_";

const NoteValueToCreateSchema = z.strictObject({
  ...NoteValueBaseSchema.shape,
  createdAt: NoteValueBaseSchema.shape.createdAt.nullable(),
  id: z.null("Id of notes value to create must be null"),
  tempId: z.string().optional(),
  updatedAt: NoteValueBaseSchema.shape.updatedAt.nullable(),
});
export default NoteValueToCreateSchema;
