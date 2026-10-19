import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspaceNotesCreationPostAction from "./notes/index.vue";

/**
 * Workspace type-specific post-creation action component registry.
 *
 * @description
 * Maps a workspace type to the component that interprets and performs its
 * opaque post-creation action. Missing entries mean the type has no such
 * action.
 */
const __workspaceCreationPostActionComponentMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspaceNotesCreationPostAction,
};
export default __workspaceCreationPostActionComponentMap;
