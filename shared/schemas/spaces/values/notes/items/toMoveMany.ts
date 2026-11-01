import z from "zod";

import NoteItemBaseSchema from "./_.js";
import NoteItemToMoveSchema from "./toMove.js";

const NoteItemsToMoveManySchema = z.strictObject({
  noteItemIds: z
    .array(NoteItemBaseSchema.shape.id, {
      error: "Note items to move must be an array of ids",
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
        message: "Note item ids to move must be unique",
      });
    }),
  ...NoteItemToMoveSchema.shape,
});
export default NoteItemsToMoveManySchema;
