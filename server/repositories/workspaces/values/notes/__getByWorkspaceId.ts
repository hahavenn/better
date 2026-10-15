import { asc, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type {
  DbNote,
  DbNoteWithValues,
} from "~~/server/types/workspaces/values/notes/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { notesTable } from "~~/server/db/schemas/notes.js";
import { notesValuesTable } from "~~/server/db/schemas/notesValues.js";

import db from "~~/server/db/index.js";

/**
 * Get notes by workspaceId
 */
export default async function (
  workspaceId: DbNote["workspaceId"],
): RepositoryResult<DbNoteWithValues[]> {
  try {
    const dbResult = await withDbRetry(() =>
      db
        .select()
        .from(notesTable)
        .leftJoin(notesValuesTable, eq(notesTable.id, notesValuesTable.noteId))
        .where(eq(notesTable.workspaceId, workspaceId))
        // Notes provide stable arrival order for unlinked heads; values are
        // displayed in creation order (new ones go last)
        .orderBy(
          asc(notesTable.createdAt),
          asc(notesTable.id),
          asc(notesValuesTable.createdAt),
          asc(notesValuesTable.id),
        ),
    );

    const notes: DbNoteWithValues[] = [];

    for (const r of dbResult) {
      let note = notes.find((n) => n.id === r.notes?.id);
      if (!note) {
        notes.push({
          ...r.notes,
          values: [],
        });
        note = notes.find((n) => n.id === r.notes?.id);
      }

      const noteValue = r.notesValues;
      if (!noteValue) {
        continue;
      }

      note?.values.push(noteValue);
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
