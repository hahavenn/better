import { v4 } from "uuid";

import type {
  WorkspaceDataToCreate,
  WorkspacesCreationResult,
} from "~~/shared/types/workspaces.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";

/**
 * Create `workspaces` with specified type
 *
 * @param workspaces - list of workspaces to create
 */
export default async function (workspaces: WorkspaceDataToCreate[]) {
  // For 'afterId' workspaces order
  let lastWorkspaceId: string | undefined;
  const result: WorkspacesCreationResult = {
    failed: [],
    success: [],
  };

  for (const w of workspaces) {
    const workspaceId = v4();

    // biome-ignore lint/performance/noAwaitInLoops: for DB operations safety
    const createResult = await WorkspacesRepository.create({
      ...w,
      afterId: w.afterId ?? lastWorkspaceId ?? null,
      id: workspaceId,
      values: w.values.map((v) => ({
        ...v,
        workspaceId,
      })),
    });

    lastWorkspaceId = workspaceId;

    if (createResult.error) {
      result.failed.push({
        reason: createResult.error.message,
        tempId: w.tempId,
      });
    } else {
      result.success.push({
        id: workspaceId,
        tempId: w.tempId,
      });
    }
  }

  return result;
}
