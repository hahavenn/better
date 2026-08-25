import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspaceWithUnpreparedValues } from "~~/server/types/workspaces.js";

import LOG_TYPES from "~~/server/constants/logs.js";
import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import db from "~~/server/db/index.js";

import NotesService from "~~/server/services/notes/index.js";

import NotesRepository from "../notes/index.js";

/**
 * Create workspace
 *
 * @param toCreate - workspace to create
 */
export default async function (
  toCreate: DbWorkspaceWithUnpreparedValues,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        await tx.insert(workspacesTable).values(toCreate);

        if (toCreate.values.length > 0) {
          const createValuesResult = await {
            [WORKSPACE_TYPES.NOTES]: async () =>
              NotesRepository.runCreateMultipleWithNotesValuesTransaction(
                tx,
                await NotesService.prepareToCreate(
                  toCreate.values.map((v) => ({
                    ...v,
                    workspaceId: toCreate.id,
                  })),
                ),
              ),
          }[toCreate.type]();
          if (createValuesResult.error) {
            throw createValuesResult.error;
          }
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
