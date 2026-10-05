import z from "zod";

import NoteBaseSchema from "./_";
import NoteValueToCreateSchema from "./values/toCreate";

const NoteToCreateSchema = z
  .strictObject({
    ...NoteBaseSchema.shape,
    createdAt: NoteBaseSchema.shape.createdAt.nullable(),
    id: z.null("Id of note to create must be null"),

    tempId: z.string().optional(),

    updatedAt: NoteBaseSchema.shape.updatedAt.nullable(),
    values: z.array(
      z.strictObject({
        ...NoteValueToCreateSchema.shape,
        noteId: z.null("NoteId of note to create must be null"),
      }),
      {
        error: "Note's values must be NotesValues to create",
      },
    ),
  })
  .refine(
    (data) =>
      !(
        data.canBeComplete === false &&
        data.values.some((v) => v.complete === true)
      ),
    {
      error:
        "Note value 'complete' can't be true when note's 'canBeComplete' is false",
    },
  );
export default NoteToCreateSchema;
