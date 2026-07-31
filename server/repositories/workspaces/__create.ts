import { logger } from "#imports";

import db from "~~/server/db/index.js";

import type { DbWorkspaceWithUnpreparedValues } from "~~/server/types/workspaces.js";
import type { RepositoryResult } from "~~/server/types/repository.js";

import NotesRepository from "../notes/index.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces.js";

import NotesService from "~~/server/services/notes/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import LOG_TYPES from "~~/server/constants/logs.js";
import { workspacesTable } from "~~/server/db/schemas/workspaces.js";

/**
 * Create workspace
 * 
 * @param toCreate - workspace to create
 */
export default async function(
  toCreate: DbWorkspaceWithUnpreparedValues
): RepositoryResult<{ success: true }> {
  try {
    await db.transaction(async (tx) => {
      await tx.insert(workspacesTable).values(toCreate)

      const createValuesResult = await {
        [WORKSPACE_TYPES.NOTES]: () => {
          return NotesRepository.runCreateMultipleWithNotesValuesTransaction(
            tx, 
            NotesService.prepareToCreate(toCreate.values.map(v => ({ ...v, workspaceId: toCreate.id })))
          )
        }
      }[toCreate.type]()
      if(createValuesResult.error) throw createValuesResult.error
    })
    return { data: { success: true } }
  } catch (error) {
    if(CustomError.check(error)) return { error }

    logger(error, { type: LOG_TYPES.SQLITE })
    return { error: { code: CustomError.codes.FATAL, message: "Fatal" } }
  }
}