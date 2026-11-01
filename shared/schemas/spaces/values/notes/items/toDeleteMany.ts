import z from "zod";

import NoteItemBaseSchema from "./_.js";

const NoteItemsToDeleteManySchema = z
  .array(NoteItemBaseSchema.shape.id, {
    error: "Note items to delete must be an array of ids",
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
      message: "Note item ids to delete must be unique",
    });
  });
export default NoteItemsToDeleteManySchema;
