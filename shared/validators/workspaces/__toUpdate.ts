import type { ValidatorResult } from "~~/shared/types/validators.js";
import type {
  WorkspaceBase,
  WorkspaceDataToUpdate,
} from "~~/shared/types/workspaces";

import WorkspaceToUpdateSchema from "~~/shared/schemas/workspaces/toUpdate.js";

/**
 * Validate workspace to update
 *
 * @param workspaceId id of workspace to update
 * @param toUpdate workspace to update
 */
export default function (
  workspaceId: WorkspaceBase["id"],
  toUpdate: unknown,
): ValidatorResult<WorkspaceDataToUpdate> {
  const parsed = WorkspaceToUpdateSchema.safeParse(toUpdate);

  if (!parsed.success) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect workspace data to update",
    };
  }

  if (Object.keys(parsed.data).length === 0) {
    return {
      error: "No data to update",
    };
  }

  if (parsed.data.afterId === workspaceId) {
    return {
      error: "Workspace's after id can't be same as workspaceId itself",
    };
  }

  return {
    data: parsed.data,
  };
}
