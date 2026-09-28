import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import { DEFAULT_BASE_SETTINGS } from "~~/shared/constants/workspaces/baseSettings.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

/**
 * Create base workspace data with default values
 *
 * Defaults:
 * - `baseSettings` = `{ pinned: false }` (default base workspace settings)
 * - `createdAt` = `"2026-04-26T15:49:30.472Z"`
 * - `description` = generated unique string
 * - `id` = `null`
 * - `name` = generated unique string
 * - `settings` = `{ progressBar: false, defaultExpanded: true, deleteWithoutConfirm: false }` (default `notes` workspace settings)
 * - `type` = `"notes"`
 * - `updatedAt` = `"2026-04-26T15:49:30.472Z"`
 * - `values` = `[]`
 *
 * @param userId - user id to set in the workspace data
 * @param overrides - optional overrides for default values
 */
export default function (
  userId: string,
  overrides?: Partial<WorkspaceDataToCreate>,
): WorkspaceDataToCreate {
  return {
    baseSettings: {
      ...DEFAULT_BASE_SETTINGS,
    },
    createdAt: "2026-04-26T15:49:30.472Z",
    description: ApiHelper.generate(),
    id: null,
    name: ApiHelper.generate(),
    settings: WorkspacesNotesSettingsHelper.createBaseData(),
    type: "notes",
    updatedAt: "2026-04-26T15:49:30.472Z",
    userId,
    values: [],
    ...overrides,
  };
}
