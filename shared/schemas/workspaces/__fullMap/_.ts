import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspacesNotesFullSchema from "./notes.js";

const __workspaceFullSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspacesNotesFullSchema,
};
export default __workspaceFullSchemaMap;
