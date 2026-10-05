import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import { DEFAULT_NOTES_SETTINGS } from "./notes.js";

/**
 * Default workspace settings registry
 *
 * @description
 * Maps workspace type to its default settings. A type without settings has
 * no entry in this map — absence of an entry is a valid state, not an error
 */
const __workspaceDefaultSettingsMap = {
  [WORKSPACE_TYPES.NOTES]: DEFAULT_NOTES_SETTINGS,
};
export default __workspaceDefaultSettingsMap;
