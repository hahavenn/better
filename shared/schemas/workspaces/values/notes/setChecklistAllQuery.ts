import z from "zod";

const NotesSetChecklistAllQuerySchema = z.strictObject({
  checklistAll: z.literal("true", {
    error: "'checklistAll' must be 'true'",
  }),
  enabled: z.enum(
    [
      "false",
      "true",
    ],
    {
      error: "'enabled' must be 'true' or 'false'",
    },
  ),
});
export default NotesSetChecklistAllQuerySchema;
