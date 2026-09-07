import type { DbWorkspace } from "~~/server/types/workspaces/index.js";
import type {
  WorkspacesGetFilters,
  WorkspaceWithSettings,
} from "~~/shared/types/workspaces/core.js";

import CustomError, {
  type CustomErrorType,
} from "~~/shared/helpers/error/customError.js";

import WorkspacesRepository from "~~/server/repositories/workspaces/index.js";
import __settingsRepositoryMap from "../../repositories/workspaces/settings/_.js";

import __extractSettings from "./__extractSettings.js";

/**
 * Get workspaces of related user with their type-specific settings merged
 *
 * @description
 * Workspace settings are type-specific and optional: only workspace types
 * with a registered settings repository fetch and merge their settings, other
 * types get `settings: null`
 *
 * @param userId id of user those workspaces are should be returned
 * @param filters filters for returning workspaces
 */
export default async function (
  userId: DbWorkspace["userId"],
  filters?: WorkspacesGetFilters,
): Promise<
  | {
      error: CustomErrorType;
      data?: never;
    }
  | {
      data: WorkspaceWithSettings[];
      error?: never;
    }
> {
  const workspacesResult = await WorkspacesRepository.getWithFilters(
    userId,
    filters,
  );
  if (workspacesResult.error) {
    return {
      error: workspacesResult.error,
    };
  }

  // Settings are optional per type: a workspace type without a registered
  // settings repository has no settings to fetch and merge
  const settingsByWorkspaceId = new Map<string, Record<string, unknown>>();
  for (const [type, settingsRepository] of Object.entries(
    __settingsRepositoryMap,
  )) {
    if (!settingsRepository) {
      continue;
    }

    const workspaceIds = workspacesResult.data
      .filter((w) => w.type === type)
      .map((w) => w.id);
    if (workspaceIds.length === 0) {
      continue;
    }

    const settingsResult =
      // biome-ignore lint/performance/noAwaitInLoops: one query per settings-bearing type, sequential execution keeps fail-fast behavior
      await settingsRepository.getByWorkspaceIds(workspaceIds);
    if (settingsResult.error) {
      return {
        error: settingsResult.error,
      };
    }

    for (const s of settingsResult.data) {
      settingsByWorkspaceId.set(s["workspaceId"], s);
    }
  }

  const workspacesWithSettings: WorkspaceWithSettings[] = [];
  for (const w of workspacesResult.data) {
    // Workspace type without a registered settings adapter - `settings` is null
    if (!__settingsRepositoryMap[w.type]) {
      workspacesWithSettings.push({
        ...w,
        settings: null,
      } as unknown as WorkspaceWithSettings);
      continue;
    }

    const settings = settingsByWorkspaceId.get(w.id);
    // Every workspace type with settings has its settings row created together
    // with the workspace, so a missing settings row means data inconsistency
    if (!settings) {
      return {
        error: {
          code: CustomError.codes.FATAL,
          message: "Fatal",
        },
      };
    }

    workspacesWithSettings.push({
      ...w,
      // Settings merge under the `settings` key (all fields except the
      // service `workspaceId` column), so new settings don't require
      // changes here
      settings: __extractSettings(settings),
    } as WorkspaceWithSettings);
  }

  return {
    data: workspacesWithSettings,
  };
}
