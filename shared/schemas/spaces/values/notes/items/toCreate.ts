import z from "zod";

import isValidItem from "~~/shared/helpers/files/isValidItem.js";

import NoteItemBaseSchema from "./_";

const NoteItemToCreateSchema = z
  .strictObject({
    ...NoteItemBaseSchema.shape,
    createdAt: NoteItemBaseSchema.shape.createdAt.nullable(),
    id: z.null("Id of note item to create must be null"),
    tempId: z.string().optional(),
    updatedAt: NoteItemBaseSchema.shape.updatedAt.nullable(),
  })
  .refine(isValidItem, {
    error: "Note item content does not match its type",
  });
export default NoteItemToCreateSchema;
