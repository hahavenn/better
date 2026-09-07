import { v4 } from "uuid";

import type { Transaction } from "~~/server/types/transaction.js";
import type {
  WorkspaceDataToCreate,
  WorkspacesCreationResult,
} from "~~/shared/types/workspaces/core.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "../../repositories/workspaces/settings/_.js";

/**
 * Create `workspaces` with specified type
 *
 * @description
 * Type-specific workspace settings (e.g. `progressBar` for `notes`) arrive
 * nested under the `settings` key of the create data and are created within
 * the same transaction as the workspace. Workspace types without settings
 * (or without a registered adapter) are created without a settings callback
 *
 * @param workspaces - list of workspaces to create
 */
export default async function (
  workspaces: WorkspaceDataToCreate[],
): Promise<WorkspacesCreationResult> {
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

    // Settings must not leak into the `workspaces` table insert
    const { settings, ...workspaceData } = w;
    const settingsRepository = __settingsRepositoryMap[w.type];
    const runSettingsCreateTransaction =
      settingsRepository && settings
        ? (tx: Transaction) =>
            settingsRepository.runCreateTransaction(tx, {
              workspaceId,
              ...settings,
            })
        : undefined;

    // for DB operations safety create one-by-one on loop
    const createResult = await WorkspacesRepository.create(
      {
        ...workspaceData,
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
      },
      runSettingsCreateTransaction,
    );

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
