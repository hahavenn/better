import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

import type { DbWorkspace } from "~~/server/types/workspaces.js";

export default async function(
  workspaceId: DbWorkspace['id'],
  toReturn?: Parameters<typeof WorkspacesRepository.getById>[1]
) {
  return await (
    toReturn
      ? WorkspacesRepository.getById(workspaceId, toReturn)
      : WorkspacesRepository.getById(workspaceId)
  )
}