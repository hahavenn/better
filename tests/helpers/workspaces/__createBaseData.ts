import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/workspaces/baseSettings.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

export type WorkspaceCommonDataToCreate = Omit<
  WorkspaceDataToCreate,
  "settings" | "type" | "values"
>;

/**
 * Create common workspace data with default values
 *
 * Defaults:
 * - `baseSettings` = `{ pinned: false }` (default base workspace settings)
 * - `createdAt` = `"2026-04-26T15:49:30.472Z"`
 * - `description` = generated unique string
 * - `id` = `null`
 * - `name` = generated unique string
 * - `updatedAt` = `"2026-04-26T15:49:30.472Z"`
 *
 * @param userId - User id to set in the workspace data
 * @param overrides - Optional overrides for common default values
 * @return Common workspace creation fields without type-owned data
 */
export default function (
  userId: string,
  overrides?: Partial<WorkspaceCommonDataToCreate>,
): WorkspaceCommonDataToCreate {
  return {
    baseSettings: {
      ...DEFAULT_BASE_SETTINGS,
    },
    createdAt: "2026-04-26T15:49:30.472Z",
    description: ApiHelper.generate(),
    id: null,
    name: ApiHelper.generate(),
    updatedAt: "2026-04-26T15:49:30.472Z",
    userId,
    ...overrides,
  };
}
