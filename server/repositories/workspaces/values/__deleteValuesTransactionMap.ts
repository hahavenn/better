import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.ts";

import NotesRepository from "./notes/index.ts";

export default {
  [WORKSPACE_TYPES.NOTES]: NotesRepository.runDeleteByWorkspaceIdTransaction,
};
