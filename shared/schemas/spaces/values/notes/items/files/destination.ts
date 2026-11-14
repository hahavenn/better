import z from "zod";

import NoteFileReplacementSchema from "./replacement.js";

/**
 * Notes-owned destination context carried by the browser upload queue.
 */
const NoteFileUploadDestinationSchema = z.strictObject({
  noteId: z.uuid({
    version: "v4",
  }),
  replacement: NoteFileReplacementSchema.nullable().default(null),
  spaceId: z.uuid({
    version: "v4",
  }),
});
export default NoteFileUploadDestinationSchema;
