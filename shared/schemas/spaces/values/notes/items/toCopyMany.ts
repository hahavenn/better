import z from "zod";

import NoteItemBaseSchema from "./_.js";
import NoteItemToCopySchema from "./toCopy.js";

const NoteItemsToCopyManySchema = z.strictObject({
  noteItemIds: z
    .array(NoteItemBaseSchema.shape.id, {
      error: "Note items to copy must be an array of ids",
    })
    .min(1, {
      error: "At least one note item id must be provided",
    })
    .superRefine((ids, context) => {
      if (new Set(ids).size === ids.length) {
        return;
      }

      context.addIssue({
        code: "custom",
        message: "Note item ids to copy must be unique",
      });
    }),
  ...NoteItemToCopySchema.shape,
});
export default NoteItemsToCopyManySchema;
