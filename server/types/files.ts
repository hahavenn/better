import type { filesTable } from "~~/server/db/schemas/files.js";
import type { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";

export type DbFile = typeof filesTable.$inferSelect;
export type DbFileUpload = typeof fileUploadsTable.$inferSelect;

/**
 * Feature-owned file lifecycle capabilities.
 *
 * @description
 * Access methods return data/errors. Transaction callbacks propagate failures
 * to the owning repository transaction so publication and cleanup can roll back.
 */
export type FileConsumerAdapter = {
  /**
   * Internal consumer key stored on managed upload reservations.
   */
  key: string;
  /**
   * Check owned upload destinations in one batch.
   */
  getAccessibleUploadIds: (
    userId: string,
    ids: string[],
  ) => RepositoryResult<string[]>;
  /**
   * Check whether an owned feature entity still references an original.
   */
  hasFileReference: (userId: string, id: string) => RepositoryResult<boolean>;
  /**
   * Resolve live original references inside the caller's cleanup transaction.
   */
  getReferencedFiles: (tx: Transaction, ids: string[]) => Promise<string[]>;
  /**
   * Resolve live upload destinations inside the cleanup transaction.
   */
  getReferencedUploads: (tx: Transaction, ids: string[]) => Promise<string[]>;
  /**
   * Attach the verified original inside its publication transaction.
   */
  runFinishTransaction: (
    tx: Transaction,
    upload: DbFileUpload,
  ) => Promise<void>;
};

export type FileUploadReservationOptions = {
  consumer: string | null;
  runCreateTransaction?: (
    tx: Transaction,
    uploads: DbFileUpload[],
  ) => Promise<void>;
};

export type RunFileReferencesTransaction = (
  tx: Transaction,
  consumer: string,
  kind: "files" | "uploads",
  ids: string[],
) => Promise<string[] | null>;
