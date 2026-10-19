import type {
  WorkspaceDataToCreate,
  WorkspacePerTypeDataToCreate,
} from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspacesNotesSettingsHelper from "~~/tests/helpers/workspaces/settings/notes/index.js";

import __createCommonData from "../__createBaseData.js";

type NotesPerTypeDataToCreate = Extract<
  WorkspacePerTypeDataToCreate,
  {
    type: typeof WORKSPACE_TYPES.NOTES;
  }
>;
type NotesWorkspaceDataToCreate = Omit<
  WorkspaceDataToCreate,
  "settings" | "type" | "values"
> &
  NotesPerTypeDataToCreate;

/**
 * Create valid Notes workspace data with default values.
 *
 * @param userId - User id to set in the common workspace data
 * @param overrides - Optional overrides for Notes workspace data
 * @return Complete Notes workspace creation data
 */
export default function (
  userId: string,
  overrides?: Partial<NotesWorkspaceDataToCreate>,
): NotesWorkspaceDataToCreate {
  return {
    ...__createCommonData(userId),
    settings: WorkspacesNotesSettingsHelper.createBaseData(),
    type: WORKSPACE_TYPES.NOTES,
    values: [],
    ...overrides,
  };
}
