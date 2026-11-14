import type z from "zod";

import type FileFingerprintSchema from "~~/shared/schemas/files/fingerprint.js";
import type FileMetadataSchema from "~~/shared/schemas/files/metadata.js";
import type FilesToCreateUploadsSchema from "~~/shared/schemas/files/toCreateUploads.js";
import type FileUploadSchema from "~~/shared/schemas/files/upload.js";

export type FileFingerprint = z.output<typeof FileFingerprintSchema>;
export type FileMetadata = z.output<typeof FileMetadataSchema>;
export type FileUpload = z.output<typeof FileUploadSchema>;
export type FilesToCreateUploads = z.output<typeof FilesToCreateUploadsSchema>;

/**
 * Environment-provided SHA-256 operation for the shared file fingerprint.
 *
 * @param bytes - Bytes to hash without modifying their contents
 *
 * @return Exactly 32 digest bytes, synchronously or asynchronously
 */
export type FileFingerprintDigest = (
  bytes: Uint8Array<ArrayBuffer>,
) => Uint8Array | Promise<Uint8Array>;
