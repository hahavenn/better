import z from "zod";

const NotesMoveAllQuerySchema = z.strictObject({
  moveAll: z.literal("true", {
    error: "'moveAll' must be 'true'",
  }),
});
export default NotesMoveAllQuerySchema;
