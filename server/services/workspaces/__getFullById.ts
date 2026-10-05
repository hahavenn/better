import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { WorkspaceFull } from "~~/shared/types/workspaces/core.js";

import BaseSettingsRepository from "~~/server/repositories/workspaces/baseSettings/index.js";
import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "~~/server/repositories/workspaces/settings/_.js";
import __getValuesByWorkspaceId from "~~/server/repositories/workspaces/values/__getValuesByWorkspaceId.js";

import __extractSettings from "./__extractSettings.js";

/**
 * Get full info about workspace by `workspaceId`
 *
 * @description
 * Base workspace settings are shared by all types and always present under
 * the `baseSettings` key. Type-specific workspace settings are optional:
 * only workspace types with a registered settings repository fetch and merge
 * their settings
 */
export default async function (workspaceId: DbWorkspace["id"]): Promise<
  | {
      error: CustomErrorType;
      data?: never;
    }
  | {
      data: WorkspaceFull;
      error?: never;
    }
> {
  const workspaceGetResult = await WorkspacesRepository.getById(workspaceId);
  if (workspaceGetResult.error) {
    return {
      error: workspaceGetResult.error,
    };
  }

  const baseSettingsResult = await BaseSettingsRepository.getByWorkspaceId(
    workspaceGetResult.data.id,
  );
  if (baseSettingsResult.error) {
    return {
      error: baseSettingsResult.error,
    };
  }

  const settingsRepository =
    __settingsRepositoryMap[workspaceGetResult.data.type];
  const settingsResult = settingsRepository
    ? await settingsRepository.getByWorkspaceId(workspaceGetResult.data.id)
    : undefined;
  if (settingsResult?.error) {
    return {
      error: settingsResult.error,
    };
  }

  // @todo move to separate
  const values = await __getValuesByWorkspaceId[workspaceGetResult.data.type](
    workspaceGetResult.data.id,
  );
  if (values.error) {
    return {
      error: values.error,
    };
  }

  return {
    data: {
      ...workspaceGetResult.data,
      // Base settings always live under the `baseSettings` key and are always
      // present (`workspaceId` is a service column and is not merged)
      baseSettings: __extractSettings(baseSettingsResult.data),
      // Settings always live under the `settings` key: an object for types
      // with settings, `null` for types without - no key flickering
      // (`workspaceId` is a service column and is not merged)
      settings: settingsResult ? __extractSettings(settingsResult.data) : null,
      values: values.data ?? [],
      // Workspace types with a settings getter always have their settings row,
      // types without one don't add settings fields - the result always
      // matches the workspace type's full schema
    } as WorkspaceFull,
  };
}
