import z from "zod";

const NotesCopyAllQuerySchema = z.strictObject({
  copyAll: z.literal("true", {
    error: "'copyAll' must be 'true'",
  }),
});
export default NotesCopyAllQuerySchema;
