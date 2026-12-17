import { and, eq, inArray, isNotNull, isNull, lt, sql } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RunFileReferencesTransaction } from "~~/server/types/files.js";
import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";
import { UPLOAD_EXPIRATION_MS } from "~~/shared/constants/files.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";

import db from "~~/server/db/index.js";

/**
 * Find unreferenced managed resources through transaction-scoped consumer
 * capabilities.
 *
 * @param tx - Current cleanup transaction
 * @param rows - Managed resource candidates
 * @param kind - Resource category
 * @param runReferencesTransaction - Registered reference lookup
 *
 * @return Unreferenced resource UUIDs; unknown consumers retain their data
 */
async function __unreferenced(
  tx: Transaction,
  rows: {
    id: string;
    consumer: string | null;
  }[],
  kind: "files" | "uploads",
  runReferencesTransaction: RunFileReferencesTransaction,
) {
  const groups = new Map<string, string[]>();
  for (const row of rows) {
    if (row.consumer !== null) {
      const ids = groups.get(row.consumer) ?? [];
      ids.push(row.id);
      groups.set(row.consumer, ids);
    }
  }
  const groupsToRemove = await Promise.all(
    [
      ...groups,
    ].map(async ([consumer, ids]) => {
      const live = await runReferencesTransaction(tx, consumer, kind, ids);
      if (live === null) {
        return [];
      }
      const referenced = new Set(live);
      return ids.filter((id) => !referenced.has(id));
    }),
  );
  return groupsToRemove.flat();
}

/**
 * Collect expired resources and consumer-owned resources without references.
 *
 * @param runReferencesTransaction - Consumer lookups supplied by the service
 *
 * @return Resource UUIDs whose disk bytes can be removed
 */
export default async function (
  runReferencesTransaction: RunFileReferencesTransaction,
): RepositoryResult<string[]> {
  try {
    const result = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const grace = new Date(Date.now() - 60_000).toISOString();
        const pending = await tx
          .select({
            id: fileUploadsTable.id,
            consumer: fileUploadsTable.consumer,
          })
          .from(fileUploadsTable)
          .where(
            and(
              isNull(fileUploadsTable.fileId),
              isNotNull(fileUploadsTable.consumer),
              lt(fileUploadsTable.updatedAt, grace),
            ),
          )
          .for("update");
        const abandoned = await __unreferenced(
          tx,
          pending,
          "uploads",
          runReferencesTransaction,
        );
        const expired = await tx
          .delete(fileUploadsTable)
          .where(
            and(
              isNull(fileUploadsTable.fileId),
              sql`(${fileUploadsTable.updatedAt} < ${new Date(Date.now() - UPLOAD_EXPIRATION_MS).toISOString()}${abandoned.length > 0 ? sql` or ${inArray(fileUploadsTable.id, abandoned)}` : sql``})`,
            ),
          )
          .returning({
            id: fileUploadsTable.id,
          });
        const originals = await tx
          .select({
            id: filesTable.id,
            consumer: fileUploadsTable.consumer,
          })
          .from(filesTable)
          .innerJoin(
            fileUploadsTable,
            eq(fileUploadsTable.fileId, filesTable.id),
          )
          .where(
            and(
              lt(filesTable.updatedAt, grace),
              isNotNull(fileUploadsTable.consumer),
            ),
          );
        const unused = await __unreferenced(
          tx,
          originals,
          "files",
          runReferencesTransaction,
        );
        if (unused.length > 0) {
          // Consumer foreign keys protect a concurrent reference created after the lookup.
          await tx.delete(filesTable).where(inArray(filesTable.id, unused));
        }
        return [
          ...expired.map((row) => row.id),
          ...unused,
        ];
      }),
    );

    return {
      data: result,
    };
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
      };
    }
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isPostgreSQLError(error)) {
      switch (error.cause.code) {
        case "40001":
        case "40P01": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.DATABASE,
          });
          return {
            error: {
              code: CustomError.codes.FATAL,
              message: "Fatal",
            },
          };
        }
      }
    }

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
