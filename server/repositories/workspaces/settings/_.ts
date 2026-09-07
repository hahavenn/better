import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import NotesSettingsRepository from "~~/server/repositories/workspaces/settings/notes/index.js";

/**
 * Settings adapters per workspace type
 *
 * @description
 * Single registration point for workspace type settings: a workspace type with
 * settings adds one entry here (its keys and repository operations) and the
 * workspace services pick it up by type. Core types register their adapter
 * directly; future plugin types register theirs the same way (their settings
 * repository ships with the plugin package)
 */
const __settingsRepositoryMap = {
  [WORKSPACE_TYPES.NOTES]: NotesSettingsRepository,
};
export default __settingsRepositoryMap;
