import WorkspacesRepository from "~~/server/repositories/workspaces/index.js"

import type { DbWorkspace } from "~~/server/types/workspaces.js"

/**
 * Delete workspace and all related data by workspaceId
 */
export default async function(workspaceId: DbWorkspace['id']) {
  return await WorkspacesRepository.deleteById(workspaceId)
}