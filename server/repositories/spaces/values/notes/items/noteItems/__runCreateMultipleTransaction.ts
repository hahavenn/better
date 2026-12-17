import { eq, inArray } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbNoteItem } from "~~/server/types/spaces/values/notes/items/noteItems.js";
import type { Transaction } from "~~/server/types/transaction.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";
import getItemType from "~~/shared/helpers/files/getItemType.js";

import { filesTable } from "~~/server/db/schemas/files.js";
import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";

/**
 * Run transaction of creating new note items
 */
export default async function (
  tx: Transaction,
  toCreate: DbNoteItem[],
): RepositoryResult<{
  success: true;
}> {
  try {
    const fileIds = [
      ...new Set(
        toCreate.flatMap((item) =>
          item.fileId
            ? [
                item.fileId,
              ]
            : [],
        ),
      ),
    ];
    const originals =
      fileIds.length > 0
        ? await tx
            .select()
            .from(filesTable)
            .where(inArray(filesTable.id, fileIds))
        : [];
    const destinations = await tx
      .select({
        noteId: notesTable.id,
        userId: spacesTable.userId,
      })
      .from(notesTable)
      .innerJoin(spacesTable, eq(spacesTable.id, notesTable.spaceId))
      .where(
        inArray(notesTable.id, [
          ...new Set(toCreate.map((item) => item.noteId)),
        ]),
      );
    for (const item of toCreate) {
      const file = originals.find((original) => original.id === item.fileId);
      const owner = destinations.find(
        (destination) => destination.noteId === item.noteId,
      )?.userId;
      if (
        item.type === "text"
          ? item.fileId !== null
          : !file ||
            file.userId !== owner ||
            getItemType(file.mime) !== item.type
      ) {
        throw CustomError.create({
          code: CustomError.codes.NOT_FOUND,
          message: "File not found",
        });
      }
    }
    await withDbRetry(() => tx.insert(noteItemsTable).values(toCreate));

    return {
      data: {
        success: true,
      },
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
          throw error;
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
