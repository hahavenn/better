import z from "zod";

import isValidItem from "~~/shared/helpers/files/isValidItem.js";

import NoteBaseSchema from "./_";
import NoteItemToCreateSchema from "./items/toCreate";

const NoteToCreateSchema = z
  .strictObject({
    ...NoteBaseSchema.shape,
    createdAt: NoteBaseSchema.shape.createdAt.nullable(),
    id: z.null("Id of note to create must be null"),

    tempId: z.string().optional(),

    updatedAt: NoteBaseSchema.shape.updatedAt.nullable(),
    items: z.array(
      z
        .strictObject({
          ...NoteItemToCreateSchema.shape,
          noteId: z.null("NoteId of note to create must be null"),
        })
        .refine(isValidItem, {
          error: "Note item content does not match its type",
        }),
      {
        error: "Note's items must be NoteItems to create",
      },
    ),
  })
  .refine(
    (data) =>
      !(
        data.canBeComplete === false &&
        data.items.some((v) => v.complete === true)
      ),
    {
      error:
        "Note item 'complete' can't be true when note's 'canBeComplete' is false",
    },
  );
export default NoteToCreateSchema;
