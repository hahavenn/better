import { isSQLiteError, logger } from "#imports";
import { eq } from "drizzle-orm";

import CustomError from "~~/shared/helpers/error/customError.js";

import type { DbWorkspace } from "~~/server/types/workspaces.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import db from "~~/server/db/index.js";
import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces.js";

/**
 * Update workspace by given id
 * 
 * @description
 * If `updatedAt` doesn't provided - manually set it to current time
 */
export default async function(
  id: DbWorkspace['id'],
  toUpdate: WorkspaceDataToUpdate
): RepositoryResult<{ success: true }> {
  try {
    await db
      .update(workspacesTable)
      .set(toUpdate)
      .where(eq(workspacesTable.id, id))
      .returning({ id: workspacesTable.id })
      .then(r => r[0])

    return { data: { success: true } }
  } catch (error: unknown) {
    if(CustomError.check(error)) return { error }

    if(isSQLiteError(error)) switch (error.cause.rawCode) {
      default: {
        logger(error.cause.code, { type: LOG_TYPES.SQLITE })
        return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
      }
    }

    logger(error)
    return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
  }
}