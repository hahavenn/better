import z from "zod";

import WorkspaceIdSchema from "~~/shared/schemas/workspaces/_id.js";

import NoteIdSchema from "./_id.js";

const NoteDataToMoveManySchema = z.strictObject({
  noteIds: z
    .array(NoteIdSchema, {
      error: "Notes to move must be an array of ids",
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
        message: "Note ids to move must be unique",
      });
    }),
  targetWorkspaceId: WorkspaceIdSchema,
});
export default NoteDataToMoveManySchema;
