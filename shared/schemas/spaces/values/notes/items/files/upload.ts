import z from "zod";

import FileUploadSchema from "~~/shared/schemas/files/upload.js";

import NoteFileReplacementSchema from "./replacement.js";

const NoteFileUploadSchema = FileUploadSchema.extend({
  itemId: z
    .uuid({
      version: "v4",
    })
    .nullable(),
  noteId: z.uuid({
    version: "v4",
  }),
  replacement: NoteFileReplacementSchema.nullable(),
  spaceId: z.uuid({
    version: "v4",
  }),
});
export default NoteFileUploadSchema;
