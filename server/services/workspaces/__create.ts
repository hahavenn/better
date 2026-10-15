import { v4 } from "uuid";

import type { Transaction } from "~~/server/types/transaction.js";
import type {
  WorkspaceDataToCreate,
  WorkspacesCreationResult,
} from "~~/shared/types/workspaces/core.js";

import monotonicISOString from "~~/server/utils/dates/monotonicISOString.js";

import BaseSettingsRepository from "~~/server/repositories/workspaces/baseSettings/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "../../repositories/workspaces/settings/_.js";

import __valuesCreateTransactionMap from "./values/__createTransactionMap.js";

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
 * Workspace type values arrive nested under the `values` key and are
 * prepared and created within the same transaction by the type's values
 * adapter (see `./values/__createTransactionMap.js`). Workspace types
 * without values (or without a registered adapter) are created without a
 * values callback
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
  let lastIssuedCreatedAt: string | null = null;

  for (const w of workspaces) {
    const workspaceId = v4();
    const createdAt: string =
      w.createdAt ??
      monotonicISOString(new Date().toISOString(), lastIssuedCreatedAt);
    if (w.createdAt === undefined || w.createdAt === null) {
      lastIssuedCreatedAt = createdAt;
    }

    // Settings and values must not leak into the `workspaces` table insert
    const { baseSettings, settings, values, ...workspaceData } = w;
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
    const valuesCreateTransaction = __valuesCreateTransactionMap[w.type];
    const runValuesCreateTransaction =
      valuesCreateTransaction && values.length > 0
        ? (tx: Transaction) => valuesCreateTransaction(tx, workspaceId, values)
        : undefined;

    // for DB operations safety create one-by-one on loop
    // biome-ignore lint/performance/noAwaitInLoops: workspaces are created one-by-one for DB operations safety
    const createResult = await WorkspacesRepository.create(
      {
        ...workspaceData,
        createdAt,
        id: workspaceId,
        updatedAt: createdAt,
      },
      runSettingsCreateTransaction,
      runBaseSettingsCreateTransaction,
      runValuesCreateTransaction,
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
