import type { PasswordVaultClient } from "~/types/spaces/values/passwords/client.js";
import type {
  PasswordEntryToImport,
  PasswordVaultAccess,
} from "~~/shared/types/spaces/values/passwords/index.js";

import {
  MAX_PASSWORD_ENTRIES,
  PASSWORD_BATCH_BYTES,
} from "~~/shared/constants/spaces/values/passwords/limits.js";

import passwordBackup from "~/utils/spaces/passwords/backup/index.js";

import PasswordEntryToImportSchema from "~~/shared/schemas/spaces/values/passwords/toImport.js";

import createDuplicateIndex from "./__createDuplicateIndex.js";
import encoder from "./__encoder.js";
import readCsvEntries from "./__readCsvEntries.js";

const PROGRESS_INTERVAL = 25;
const MAX_REPORTED_ERRORS = 100;

/**
 * File selection and mapping reused for preview and confirmation.
 */
type PasswordImportOptions = {
  file: File;
  password: string;
  secured: boolean;
  skip: boolean;

  /**
   * Zero-based login, password and description columns. −1 skips a field.
   */
  columns: number[];
};

/**
 * Validate records, check exact duplicates and optionally stage a batch.
 *
 * @description
 * A per-pass HMAC indexes candidates. The original fields determine equality.
 * Completing a pass does not publish the staged rows.
 * @param api - Client scoped to this dialog
 * @param auth - Access to the destination revision
 * @param options - File, format, mapping and duplicate policy
 * @param signal - Lifetime of this pass
 * @param advance - Receives the current record number
 * @param write - Omit for preview or provide a sink for unpublished batches
 * @return Counts and a bounded list of errors without field values
 */
export default async function (
  api: PasswordVaultClient,
  auth: PasswordVaultAccess,
  options: PasswordImportOptions,
  signal: AbortSignal,
  advance: (recordNumber: number) => void,
  write?: (rows: PasswordEntryToImport[]) => Promise<void>,
) {
  const { file, secured, skip, columns, password } = options;
  signal.throwIfAborted();

  const duplicateIndex = skip
    ? await createDuplicateIndex(api, auth, signal)
    : null;

  let pendingBytes = 0;
  const pending: {
    row: PasswordEntryToImport;
    tag: string;
  }[] = [];

  const errors: {
    line: number;
    reason: "longDescription" | "missingPassword" | "shape";
  }[] = [];
  let duplicates = 0;
  let valid = 0;
  let invalid = 0;

  /**
   * Count accepted entries and stage them only on the confirmation pass.
   */
  async function flush() {
    signal.throwIfAborted();

    const isDuplicate = duplicateIndex
      ? await duplicateIndex.getMatcher(pending)
      : null;
    signal.throwIfAborted();

    const rows: PasswordEntryToImport[] = [];

    for (const { row, tag } of pending) {
      if (isDuplicate?.(row, tag)) {
        duplicates++;
        continue;
      }

      valid++;

      if (valid <= MAX_PASSWORD_ENTRIES) {
        duplicateIndex?.remember(tag, row);

        if (write) {
          rows.push(row);
        }
      }
    }

    pending.length = 0;
    pendingBytes = 0;

    if (rows.length > 0) {
      await write?.(rows);
    }
  }

  /**
   * Validate a record and retain only its position and reason on failure.
   *
   * @param value - Untrusted CSV mapping or decoded backup record
   * @param line - One-based record number
   */
  async function visit(value: unknown, line: number) {
    signal.throwIfAborted();

    if (line % PROGRESS_INTERVAL === 0) {
      advance(line);
    }

    const parsed = PasswordEntryToImportSchema.safeParse(value);

    if (!parsed.success) {
      const field = parsed.error.issues[0]?.path[0];
      invalid++;

      if (errors.length < MAX_REPORTED_ERRORS) {
        errors.push({
          line,
          reason:
            field === "description"
              ? "longDescription"
              : field === "password"
                ? "missingPassword"
                : "shape",
        });
      }

      return;
    }

    const row = parsed.data;
    const size = encoder.encode(JSON.stringify(row)).byteLength;

    if (pending.length > 0 && pendingBytes + size > PASSWORD_BATCH_BYTES) {
      await flush();
    }

    pendingBytes += size;
    pending.push({
      row,
      tag: duplicateIndex ? await duplicateIndex.getTag(row) : "",
    });

    if (pending.length >= MAX_PASSWORD_ENTRIES) {
      await flush();
    }
  }

  if (secured) {
    await passwordBackup.read(file, password, signal, visit);
  } else {
    await readCsvEntries(file, columns, signal, visit);
  }

  await flush();
  signal.throwIfAborted();

  return {
    errors,
    duplicates,
    valid,
    invalid,
  };
}
