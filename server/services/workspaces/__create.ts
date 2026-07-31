import { v4 } from "uuid"

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js"

import type { WorkspaceDataToCreate, WorkspacesCreationResult } from "~~/shared/types/workspaces.js"

/**
 * Create `workspaces` with specified type
 * 
 * @param workspaces - list of workspaces to create
 */
export default async function(
  workspaces: WorkspaceDataToCreate[]
) {
  // For 'afterId' workspaces order
  let lastWorkspaceId: string | undefined = undefined
  const result: WorkspacesCreationResult = {
    success: [],
    failed: []
  }

  for(const w of workspaces) {
    const workspaceId = v4()

    lastWorkspaceId ??= workspaceId
    const createResult = await WorkspacesRepository.create({ 
      ...w, 
      id: workspaceId,
      afterId: lastWorkspaceId ?? null,
      values: w.values.map(v => ({ ...v, workspaceId }))
    })
    if(createResult.error) {
      result.failed.push({ tempId: w.tempId, reason: createResult.error.message })
    } else {
      result.success.push({ id: workspaceId, tempId: w.tempId })
    }
  }

  return result
}