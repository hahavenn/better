import { and, eq, inArray, isNull } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNote } from "~~/server/types/spaces/values/notes/index.js";
import type { DbNoteFileUpload } from "~~/server/types/spaces/values/notes/items/files.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { fileUploadsTable } from "~~/server/db/schemas/fileUploads.js";
import { noteFileUploadsTable } from "~~/server/db/schemas/noteFileUploads.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Read owned Notes destinations, following the current note location.
 *
 * @param userId - Authenticated owner
 * @param id - Optional upload UUID; otherwise only unfinished bindings
 *
 * @return Binding records with current space IDs
 */
export default async function (
  userId: string,
  id?: string | string[],
): RepositoryResult<
  {
    binding: DbNoteFileUpload;
    spaceId: DbNote["spaceId"];
  }[]
> {
  try {
    const result = await withDbRetry(() =>
      db
        .select({
          binding: noteFileUploadsTable,
          spaceId: notesTable.spaceId,
        })
        .from(noteFileUploadsTable)
        .innerJoin(
          fileUploadsTable,
          eq(fileUploadsTable.id, noteFileUploadsTable.uploadId),
        )
        .innerJoin(notesTable, eq(notesTable.id, noteFileUploadsTable.noteId))
        .innerJoin(spacesTable, eq(spacesTable.id, notesTable.spaceId))
        .where(
          and(
            eq(fileUploadsTable.userId, userId),
            eq(spacesTable.userId, userId),
            id
              ? Array.isArray(id)
                ? inArray(noteFileUploadsTable.uploadId, id)
                : eq(noteFileUploadsTable.uploadId, id)
              : isNull(noteFileUploadsTable.itemId),
          ),
        ),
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
