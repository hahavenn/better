import z from "zod";

import NoteValueBaseSchema from "./_";

const NoteValueToCreateSchema = z
  .strictObject({
    ...NoteValueBaseSchema.shape,
    createdAt: NoteValueBaseSchema.shape.createdAt.nullable(),
    id: z.null("Id of notes value to create must be null"),
    tempId: z.string().optional(),
    updatedAt: NoteValueBaseSchema.shape.updatedAt.nullable(),
  })
  .refine((data) => !(data.canBeComplete === false && data.complete === true), {
    error: "Note value 'complete' can't be true when 'canBeComplete' is false",
  });
export default NoteValueToCreateSchema;
