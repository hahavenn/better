import z from "zod";

const NotesDeleteAllQuerySchema = z.strictObject({
  deleteAll: z.literal("true", {
    error: "'deleteAll' must be 'true'",
  }),
});
export default NotesDeleteAllQuerySchema;
