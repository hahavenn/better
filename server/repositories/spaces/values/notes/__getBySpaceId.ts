import { asc, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type {
  DbNote,
  DbNoteWithItems,
} from "~~/server/types/spaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { noteItemsTable } from "~~/server/db/schemas/noteItems.js";
import { notesTable } from "~~/server/db/schemas/notes.js";

import db from "~~/server/db/index.js";

/**
 * Get notes by spaceId
 */
export default async function (
  spaceId: DbNote["spaceId"],
): RepositoryResult<DbNoteWithItems[]> {
  try {
    const dbResult = await withDbRetry(() =>
      db
        .select()
        .from(notesTable)
        .leftJoin(noteItemsTable, eq(notesTable.id, noteItemsTable.noteId))
        .where(eq(notesTable.spaceId, spaceId))
        // Notes provide stable arrival order for unlinked heads; items are
        // displayed in creation order (new ones go last)
        .orderBy(
          asc(notesTable.createdAt),
          asc(notesTable.id),
          asc(noteItemsTable.createdAt),
          asc(noteItemsTable.id),
        ),
    );

    const notes: DbNoteWithItems[] = [];

    for (const r of dbResult) {
      let note = notes.find((n) => n.id === r.notes?.id);
      if (!note) {
        notes.push({
          ...r.notes,
          items: [],
        });
        note = notes.find((n) => n.id === r.notes?.id);
      }

      const noteItem = r.noteItems;
      if (!noteItem) {
        continue;
      }

      note?.items.push(noteItem);
    }

    return {
      data: notes,
    };
  } catch (error) {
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
