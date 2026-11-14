import z from "zod";

import FileIdSchema from "~~/shared/schemas/files/_id.js";

const FileMetadataSchema = z.strictObject({
  id: FileIdSchema,

  mime: z
    .string()
    .min(1)
    .max(255)
    .regex(/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/),
  name: z.string().min(1).max(1024),
  size: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
});
export default FileMetadataSchema;
