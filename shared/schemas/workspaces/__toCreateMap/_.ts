import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import WorkspacesNotesToCreateSchema from "./notes.js";

const __workspaceToCreateSchemaMap = {
  [WORKSPACE_TYPES.NOTES]: WorkspacesNotesToCreateSchema,
};
export default __workspaceToCreateSchemaMap;
