import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspacesNotesSettingsToUpdateSchema from "./notes.ts";

const __workspaceToUpdateSettingsSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspacesNotesSettingsToUpdateSchema,
};
export default __workspaceToUpdateSettingsSchemaMap;
