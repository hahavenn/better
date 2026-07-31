import { logger } from "#imports";
import { eq } from "drizzle-orm";

import db from "~~/server/db/index.js";
import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbWorkspace } from "~~/server/types/workspaces.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";

import NotesRepository from "../notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Delete workspace by provided id and all related data
 * @param workspaceId - id of workspace to delete
 */
export default async function(
  workspaceId: DbWorkspace['id']
): RepositoryResult<{ success: true }> {
  try {
    await db.transaction(async (tx) => {
      const deletedData = await tx
        .delete(workspacesTable)
        .where(eq(workspacesTable.id, workspaceId))
        .returning({
          id: workspacesTable.id,
          afterId: workspacesTable.afterId,
          type: workspacesTable.type
        })
        .then(r => r[0])

      // Workspace was already deleted
      if(!deletedData) return

      // For existing workspaces - remove 'afterId' reference for deleted 'afterId'
      await tx
        .update(workspacesTable)
        .set({
          afterId: deletedData.afterId
        })
        .where(eq(workspacesTable.afterId, deletedData.id))

      const valuesDeleteTransactionResult = await {
        [WORKSPACE_TYPES.NOTES]: NotesRepository.runDeleteByWorkspaceIdTransaction
      }[deletedData.type](tx, deletedData.id)
      if(valuesDeleteTransactionResult.error) throw valuesDeleteTransactionResult.error
    })

    return { data: { success: true } }
  } catch (error) {
    if(CustomError.check(error)) return { error }

    logger(error)
    return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
  }
}