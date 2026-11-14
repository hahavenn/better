import z from "zod";

import FileIdSchema from "~~/shared/schemas/files/_id.js";
import FileMetadataSchema from "~~/shared/schemas/files/metadata.js";

const FileUploadSchema = z.strictObject({
  ...FileMetadataSchema.shape,
  fingerprint: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),

  offset: z.number().int().nonnegative(),

  fileId: FileIdSchema.nullable(),

  createdAt: z.iso.datetime({
    precision: 3,
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
  }),
});
export default FileUploadSchema;
