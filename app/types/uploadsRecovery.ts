import type z from "zod";

import type BrowserUploadRecoverySchema from "~~/shared/schemas/files/browserRecovery.js";

/**
 * Validated metadata committed beside a temporary browser-local original.
 */
export type UploadRecoveryMetadata = z.output<
  typeof BrowserUploadRecoverySchema
>;

/**
 * Fully copied local original paired with its durable recovery metadata.
 */
export type UploadRecoveryEntry = UploadRecoveryMetadata & {
  file: File;
};
