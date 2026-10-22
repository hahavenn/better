import z from "zod";

import NoteIdSchema from "./_id.js";

const NoteIdsToDuplicateSchema = z
  .array(NoteIdSchema, {
    error: "Notes to duplicate must be an array of ids",
  })
  .min(1, {
    error: "At least one note id must be provided",
  })
  .superRefine((ids, context) => {
    if (new Set(ids).size === ids.length) {
      return;
    }

    context.addIssue({
      code: "custom",
      message: "Note ids to duplicate must be unique",
    });
  });
export default NoteIdsToDuplicateSchema;
