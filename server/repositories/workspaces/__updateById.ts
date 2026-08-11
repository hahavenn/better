import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspace } from "~~/server/types/workspaces.js";
import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

/**
 * Update workspace by given id
 *
 * @description
 * If `updatedAt` doesn't provided - manually set it to current time
 */
export default async function (
  id: DbWorkspace["id"],
  toUpdate: WorkspaceDataToUpdate,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db
        .update(workspacesTable)
        .set(toUpdate)
        .where(eq(workspacesTable.id, id))
        .returning({
          id: workspacesTable.id,
        })
        .then((r) => r[0]),
    );

    return {
      data: {
        success: true,
      },
    };
  } catch (error: unknown) {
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
