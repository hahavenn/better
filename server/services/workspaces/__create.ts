import { v4 } from "uuid";

import type { Transaction } from "~~/server/types/transaction.js";
import type {
  WorkspaceDataToCreate,
  WorkspacesCreationResult,
} from "~~/shared/types/workspaces/core.js";

import BaseSettingsRepository from "~~/server/repositories/workspaces/baseSettings/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "../../repositories/workspaces/settings/_.js";

/**
 * Create `workspaces` with specified type
 *
 * @description
 * Base workspace settings arrive nested under the `baseSettings` key of the
 * create data and are always created within the same transaction as the
 * workspace. Type-specific workspace settings (e.g. `progressBar` for
 * `notes`) arrive nested under the `settings` key and are created within the
 * same transaction as well. Workspace types without settings (or without a
 * registered adapter) are created without a settings callback
 *
 * @param workspaces - list of workspaces to create
 */
export default async function (
  workspaces: WorkspaceDataToCreate[],
): Promise<WorkspacesCreationResult> {
  const result: WorkspacesCreationResult = {
    failed: [],
    success: [],
  };

  for (const w of workspaces) {
    const workspaceId = v4();
    const createdAt = w.createdAt ?? new Date().toISOString();

    // Settings must not leak into the `workspaces` table insert
    const { baseSettings, settings, ...workspaceData } = w;
    const settingsRepository = __settingsRepositoryMap[w.type];
    const runSettingsCreateTransaction =
      settingsRepository && settings
        ? (tx: Transaction) =>
            settingsRepository.runCreateTransaction(tx, {
              workspaceId,
              ...settings,
            })
        : undefined;
    const runBaseSettingsCreateTransaction = (tx: Transaction) =>
      BaseSettingsRepository.runCreateTransaction(tx, {
        workspaceId,
        ...baseSettings,
      });

    // for DB operations safety create one-by-one on loop
    // biome-ignore lint/performance/noAwaitInLoops: workspaces are created one-by-one for DB operations safety
    const createResult = await WorkspacesRepository.create(
      {
        ...workspaceData,
        createdAt,
        id: workspaceId,
        updatedAt: createdAt,
        values: w.values.map((v) => ({
          ...v,
          workspaceId,
        })),
      },
      runSettingsCreateTransaction,
      runBaseSettingsCreateTransaction,
    );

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
