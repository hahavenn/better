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
    let afterIdWorkspaceNotExist = false;
    // check for existing workspace with provided afterId in DB
    if (w.afterId) {
      // biome-ignore lint/performance/noAwaitInLoops: needed to be checked
      const isExistResult = await WorkspacesRepository.getById(w.afterId, [
        "id",
      ]);
      if (!isExistResult.data) {
        afterIdWorkspaceNotExist = true;
      }
    }

    const workspaceId = v4();
    const createdAt = w.createdAt ?? new Date().toISOString();

    // for DB operations safety create one-by-one on loop
    const createResult = await WorkspacesRepository.create({
      ...w,
      afterId: afterIdWorkspaceNotExist
        ? (lastWorkspaceId ?? null)
        : (w.afterId ?? lastWorkspaceId ?? null),
      createdAt,
      id: workspaceId,
      updatedAt: createdAt,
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
