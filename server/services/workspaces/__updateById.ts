import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

import type { DbWorkspace } from "~~/server/types/workspaces.js";
import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces.js";

/**
 * Update workspace by id
 */
export default async function(
  workspaceId: DbWorkspace['id'],
  toUpdate: WorkspaceDataToUpdate
) {
  return await WorkspacesRepository.updateById(
    workspaceId, 
    { 
      ...toUpdate, 
      updatedAt: toUpdate.updatedAt ?? new Date().toISOString()
    }
  )
}