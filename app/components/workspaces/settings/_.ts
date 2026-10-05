import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspaceNotesSettings from "./notes/index.vue";

/**
 * Workspace type-specific settings components registry
 *
 * @description
 * Maps workspace type to its settings UI component. A type without settings
 * has no entry in this map — absence of an entry is a valid state, not an
 * error
 */
const __workspaceSettingsComponentMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspaceNotesSettings,
};
export default __workspaceSettingsComponentMap;
