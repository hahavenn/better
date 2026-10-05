import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspaceNotesContent from "./notes/index.vue";

/**
 * Workspace type-specific content components registry
 *
 * @description
 * Maps workspace type to its content UI component. A type without content
 * has no entry in this map — absence of an entry is a valid state, not an
 * error
 */
const __workspaceContentComponentMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspaceNotesContent,
};
export default __workspaceContentComponentMap;
