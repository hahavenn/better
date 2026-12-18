import { v4 } from "uuid";

import type { Transaction } from "~~/server/types/transaction.js";
import type {
  SpaceDataToCreate,
  SpacesCreationResult,
} from "~~/shared/types/spaces/core.js";

import monotonicISOString from "~~/server/utils/dates/monotonicISOString.js";

import BaseSettingsRepository from "~~/server/repositories/spaces/baseSettings/index.js";
import SpacesRepository from "~~/server/repositories/spaces/index.js";
import __settingsRepositoryMap from "../../repositories/spaces/settings/_.js";

import __valuesCreateTransactionMap from "./values/__createTransactionMap.js";

/**
 * Create `spaces` with specified type
 *
 * @description
 * Base space settings arrive nested under the `baseSettings` key of the
 * create data and are always created within the same transaction as the
 * space. Type-specific space settings (e.g. `progressBar` for
 * `notes`) arrive nested under the `settings` key and are created within the
 * same transaction as well. Space types without settings (or without a
 * registered adapter) are created without a settings callback
 *
 * Space type values arrive nested under the `values` key and are
 * prepared and created within the same transaction by the type's values
 * adapter (see `./values/__createTransactionMap.js`). Space types
 * without values (or without a registered adapter) are created without a
 * values callback
 *
 * @param spaces - list of spaces to create
 */
export default async function (
  spaces: SpaceDataToCreate[],
): Promise<SpacesCreationResult> {
  const result: SpacesCreationResult = {
    failed: [],
    success: [],
  };
  let lastIssuedCreatedAt: string | null = null;

  for (const w of spaces) {
    const spaceId = v4();
    const createdAt: string =
      w.createdAt ??
      monotonicISOString(new Date().toISOString(), lastIssuedCreatedAt);
    if (w.createdAt === undefined || w.createdAt === null) {
      lastIssuedCreatedAt = createdAt;
    }

    // Settings and values must not leak into the `spaces` table insert
    const { baseSettings, settings, values, ...spaceData } = w;
    const settingsRepository = __settingsRepositoryMap[w.type];
    const runSettingsCreateTransaction =
      settingsRepository && settings
        ? (tx: Transaction) =>
            settingsRepository.runCreateTransaction(tx, {
              spaceId,
              ...settings,
            })
        : undefined;
    const runBaseSettingsCreateTransaction = (tx: Transaction) =>
      BaseSettingsRepository.runCreateTransaction(tx, {
        spaceId,
        ...baseSettings,
      });
    const valuesCreateTransaction = __valuesCreateTransactionMap[w.type];
    const runValuesCreateTransaction =
      typeof valuesCreateTransaction === "function" && values.length > 0
        ? (tx: Transaction) => valuesCreateTransaction(tx, spaceId, values)
        : undefined;

    // for DB operations safety create one-by-one on loop
    // biome-ignore lint/performance/noAwaitInLoops: spaces are created one-by-one for DB operations safety
    const createResult = await SpacesRepository.create(
      {
        ...spaceData,
        createdAt,
        id: spaceId,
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
        id: spaceId,
        tempId: w.tempId,
      });
    }
  }

  return result;
}
