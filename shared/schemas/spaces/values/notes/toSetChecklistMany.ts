import z from "zod";

import NoteIdSchema from "./_id.js";

const NoteDataToSetChecklistManySchema = z
  .array(
    z.strictObject({
      id: NoteIdSchema,
      enabled: z.boolean("Note checklist 'enabled' must be boolean"),
    }),
    {
      error: "Notes checklist updates must be an array",
    },
  )
  .min(1, {
    error: "At least one note checklist update must be provided",
  })
  .superRefine((updates, context) => {
    const ids = updates.map(({ id }) => id);
    if (new Set(ids).size === ids.length) {
      return;
    }

    context.addIssue({
      code: "custom",
      message: "Note ids to update must be unique",
    });
  });
export default NoteDataToSetChecklistManySchema;
