import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { WorkspaceDataToUpdate } from "~~/shared/types/workspaces/core.js";

import BaseSettingsRepository from "~~/server/repositories/workspaces/baseSettings/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "../../repositories/workspaces/settings/_.js";

/**
 * Update workspace by id
 *
 * @description
 * Base workspace settings arrive nested under the `baseSettings` key of the
 * update data and are updated within the same transaction as the workspace.
 * Type-specific settings (e.g. `progressBar` for `notes`) arrive nested under
 * the `settings` key and are updated within the same transaction as well.
 * Workspace types without settings (or without a registered adapter) are
 * updated without a settings repository method
 *
 * @param workspaceId - id of workspace to update
 * @param toUpdate - workspace data to update
 * @param type - type of workspace to update
 */
export default async function (
  workspaceId: DbWorkspace["id"],
  toUpdate: WorkspaceDataToUpdate,
  type: DbWorkspace["type"],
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
  // Settings must not leak into the `workspaces` table update
  const { baseSettings, settings, ...workspaceToUpdate } = toUpdate;
  const settingsRepository = __settingsRepositoryMap[type];

  return await WorkspacesRepository.updateById(
    workspaceId,
    {
      ...workspaceToUpdate,
      updatedAt: workspaceToUpdate.updatedAt ?? new Date().toISOString(),
    },
    settingsRepository && settings && Object.keys(settings).length > 0
      ? (tx) =>
          settingsRepository.runUpdateByWorkspaceIdTransaction(
            tx,
            workspaceId,
            settings,
          )
      : undefined,
    baseSettings && Object.keys(baseSettings).length > 0
      ? (tx) =>
          BaseSettingsRepository.runUpdateByWorkspaceIdTransaction(
            tx,
            workspaceId,
            baseSettings,
          )
      : undefined,
  );
}
