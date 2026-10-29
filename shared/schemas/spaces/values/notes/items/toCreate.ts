import z from "zod";

import NoteItemBaseSchema from "./_";

const NoteItemToCreateSchema = z.strictObject({
  ...NoteItemBaseSchema.shape,
  createdAt: NoteItemBaseSchema.shape.createdAt.nullable(),
  id: z.null("Id of note item to create must be null"),
  tempId: z.string().optional(),
  updatedAt: NoteItemBaseSchema.shape.updatedAt.nullable(),
});
export default NoteItemToCreateSchema;
