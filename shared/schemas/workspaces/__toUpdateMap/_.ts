import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspacesNotesToUpdateSchema from "./notes.ts";

const __workspaceToUpdateSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspacesNotesToUpdateSchema,
};
export default __workspaceToUpdateSchemaMap;
