import z from "zod";

import FileMetadataSchema from "~~/shared/schemas/files/metadata.js";

const FilesToCreateUploadsSchema = z.strictObject({
  files: z
    .array(FileMetadataSchema)
    .min(1)
    .refine(
      (files) => new Set(files.map((file) => file.id)).size === files.length,
    ),
});
export default FilesToCreateUploadsSchema;
