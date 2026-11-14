import z from "zod";

/**
 * Stable item and original identity expected by an attachment replacement.
 */
const NoteFileReplacementSchema = z.strictObject({
  fileId: z.uuid({
    version: "v4",
  }),
  itemId: z.uuid({
    version: "v4",
  }),
});
export default NoteFileReplacementSchema;
