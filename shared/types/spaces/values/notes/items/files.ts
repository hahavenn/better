import type z from "zod";

import type NoteFileUploadDestinationSchema from "~~/shared/schemas/spaces/values/notes/items/files/destination.js";
import type NoteFileReplacementSchema from "~~/shared/schemas/spaces/values/notes/items/files/replacement.js";
import type NoteFilesToCreateUploadsSchema from "~~/shared/schemas/spaces/values/notes/items/files/toCreateUploads.js";
import type NoteFileUploadSchema from "~~/shared/schemas/spaces/values/notes/items/files/upload.js";

export type NoteFileUpload = z.output<typeof NoteFileUploadSchema>;
export type NoteFileUploadDestination = z.output<
  typeof NoteFileUploadDestinationSchema
>;
export type NoteFileUploadDestinationInput = z.input<
  typeof NoteFileUploadDestinationSchema
>;
export type NoteFilesToCreateUploads = z.output<
  typeof NoteFilesToCreateUploadsSchema
>;

export type NoteFileReplacement = z.output<typeof NoteFileReplacementSchema>;
