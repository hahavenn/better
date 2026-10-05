import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

/**
 * Get type of workspace with type-checking
 *
 * @param workspace where to extract `type` property
 *
 * @returns workspace type as string or `null`
 */
export default function (workspace: unknown) {
  if (
    typeof workspace === "object" &&
    workspace !== null &&
    "type" in workspace &&
    typeof workspace.type === "string"
  ) {
    if (!Object.values(WORKSPACE_TYPES).some((t) => t === workspace.type)) {
      return null;
    }

    return workspace.type as WorkspaceType;
  }

  return null;
}
