import z from "zod";

const NotesDuplicateAllQuerySchema = z.strictObject({
  duplicateAll: z.literal("true", {
    error: "'duplicateAll' must be 'true'",
  }),
});
export default NotesDuplicateAllQuerySchema;
