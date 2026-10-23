import z from "zod";

import SpaceIdSchema from "~~/shared/schemas/spaces/_id.js";

import NoteIdSchema from "./_id.js";

const NoteDataToCopyManySchema = z.strictObject({
  noteIds: z
    .array(NoteIdSchema, {
      error: "Notes to copy must be an array of ids",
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
        message: "Note ids to copy must be unique",
      });
    }),
  targetSpaceId: SpaceIdSchema,
});
export default NoteDataToCopyManySchema;
