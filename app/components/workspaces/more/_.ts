import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspaceNotesMore from "./notes/index.vue";

/**
 * Workspace type-specific "more" dropdown options components registry
 *
 * @description
 * Maps workspace type to its options UI component rendered inside the
 * workspace "more" dropdown (rendered in the workspace header). A type
 * without options has no entry in this map — absence of an entry is a
 * valid state, not an error; the dropdown renders nothing via
 * `<component :is>`
 */
const __workspaceMoreComponentMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspaceNotesMore,
};
export default __workspaceMoreComponentMap;
