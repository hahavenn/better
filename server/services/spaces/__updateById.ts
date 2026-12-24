import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { SpaceDataToUpdate } from "~~/shared/types/spaces/core.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import BaseSettingsRepository from "~~/server/repositories/spaces/baseSettings/index.js";
import SpacesRepository from "~~/server/repositories/spaces/index.js";
import __settingsRepositoryMap from "../../repositories/spaces/settings/_.js";

/**
 * Update space by id
 *
 * @description
 * Base space settings arrive nested under the `baseSettings` key of the
 * update data and are updated within the same transaction as the space.
 * Type-specific settings (e.g. `progressBar` for `notes`) arrive nested under
 * the `settings` key and are updated within the same transaction as well.
 * Space types without settings (or without a registered adapter) are
 * updated without a settings repository method
 *
 * @param spaceId - id of space to update
 * @param toUpdate - space data to update
 * @param type - type of space to update
 */
export default async function (
  spaceId: DbSpace["id"],
  toUpdate: SpaceDataToUpdate,
  type: DbSpace["type"],
): Promise<
  | {
      data?: never;
      error: CustomErrorType;
    }
  | {
      data: {
        success: true;
      };
      error?: never;
    }
> {
  // Settings must not leak into the `spaces` table update
  const { baseSettings, settings, ...spaceToUpdate } = toUpdate;
  const settingsRepository = __settingsRepositoryMap[type];

  return await SpacesRepository.updateById(
    spaceId,
    {
      ...spaceToUpdate,
      updatedAt:
        spaceToUpdate.archivedAt ??
        spaceToUpdate.updatedAt ??
        new Date().toISOString(),
    },
    settingsRepository && settings && Object.keys(settings).length > 0
      ? (tx) =>
          settingsRepository.runUpdateBySpaceIdTransaction(
            tx,
            spaceId,
            settings,
          )
      : undefined,
    baseSettings && Object.keys(baseSettings).length > 0
      ? async (tx, archivedAt) => {
          if (archivedAt && baseSettings.pinned !== undefined) {
            return {
              error: CustomError.create({
                code: CustomError.codes.CONFLICT,
                message: "Restore the space before changing pinning",
              }),
            };
          }

          return await BaseSettingsRepository.runUpdateBySpaceIdTransaction(
            tx,
            spaceId,
            baseSettings,
          );
        }
      : undefined,
  );
}
