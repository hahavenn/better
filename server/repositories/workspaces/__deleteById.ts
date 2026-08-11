import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspace } from "~~/server/types/workspaces.js";

import LOG_TYPES from "~~/server/constants/logs.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

import NotesRepository from "../notes/index.js";

/**
 * Delete workspace by provided id and all related data
 * @param workspaceId - id of workspace to delete
 */
export default async function (
  workspaceId: DbWorkspace["id"],
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const deletedData = await tx
          .delete(workspacesTable)
          .where(eq(workspacesTable.id, workspaceId))
          .returning({
            afterId: workspacesTable.afterId,
            id: workspacesTable.id,
            type: workspacesTable.type,
          })
          .then((r) => r[0]);

        // Workspace was already deleted
        if (!deletedData) {
          return;
        }

        // For existing workspaces - remove 'afterId' reference for deleted 'afterId'
        await tx
          .update(workspacesTable)
          .set({
            afterId: deletedData.afterId,
          })
          .where(eq(workspacesTable.afterId, deletedData.id));

        const valuesDeleteTransactionResult = await {
          [WORKSPACE_TYPES.NOTES]:
            NotesRepository.runDeleteByWorkspaceIdTransaction,
        }[deletedData.type](tx, deletedData.id);
        if (valuesDeleteTransactionResult.error) {
          throw valuesDeleteTransactionResult.error;
        }
      }),
    );

    return {
      data: {
        success: true,
      },
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isSQLiteError(error)) {
      switch (error.cause.code) {
        case "SQLITE_BUSY": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.SQLITE,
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
