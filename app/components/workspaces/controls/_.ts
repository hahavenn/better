import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspaceNotesControls from "./notes/index.vue";

/**
 * Workspace type-specific controls components registry
 *
 * @description
 * Maps workspace type to its controls UI component (rendered next to the
 * workspace delete button). A type without controls has no entry in this
 * map — absence of an entry is a valid state, not an error
 */
const __workspaceControlsComponentMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspaceNotesControls,
};
export default __workspaceControlsComponentMap;
