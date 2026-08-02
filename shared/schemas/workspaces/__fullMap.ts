import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces";

import WorkspaceNotesSchema from "./notes/_.js";

const __workspaceFullSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspaceNotesSchema,
};
export default __workspaceFullSchemaMap;
