import FilesToCreateUploadsSchema from "~~/shared/schemas/files/toCreateUploads.js";

import NoteFileUploadDestinationSchema from "./destination.js";

const NoteFilesToCreateUploadsSchema = FilesToCreateUploadsSchema.extend({
  ...NoteFileUploadDestinationSchema.shape,
  replacement: NoteFileUploadDestinationSchema.shape.replacement.optional(),
}).refine((input) => !input.replacement || input.files.length === 1, {
  message: "A replacement requires exactly one file",
  path: [
    "files",
  ],
});
export default NoteFilesToCreateUploadsSchema;
