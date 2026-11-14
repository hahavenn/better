import z from "zod";

import FileUploadSchema from "./upload.js";

/**
 * Versioned browser-only recovery metadata, separate from server DTOs.
 *
 * @description
 * The original is committed separately in OPFS. Feature destination context
 * stays opaque and is validated by its consumer when used.
 */
const BrowserUploadRecoverySchema = z.strictObject({
  version: z.literal(1),

  position: z.number().int().nonnegative(),
  record: FileUploadSchema.extend({
    target: z.strictObject({
      consumer: z.string().min(1),
      context: z.unknown(),
      key: z.string().min(1),
    }),
  }),

  paused: z.boolean(),
  reserved: z.boolean(),

  savedAt: z.iso.datetime({
    precision: 3,
  }),
});

export default BrowserUploadRecoverySchema;
