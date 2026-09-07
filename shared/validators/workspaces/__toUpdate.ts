import type { ValidatorResult } from "~~/shared/types/validators.js";
import type {
  WorkspaceBase,
  WorkspaceDataToUpdate,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.js";

import __workspaceToUpdateSchemaMap from "~~/shared/schemas/workspaces/__toUpdateMap/_.js";

/**
 * Validate workspace to update
 *
 * @param workspaceId id of workspace to update
 * @param toUpdate workspace to update
 * @param type type of workspace to update
 */
export default function (
  workspaceId: WorkspaceBase["id"],
  toUpdate: unknown,
  type: WorkspaceType,
): ValidatorResult<WorkspaceDataToUpdate> {
  const schema = __workspaceToUpdateSchemaMap[type];
  // A workspace type may be registered in constants, but its schema map
  // entry may be missing (e.g. a plugin type without a registered schema)
  if (!schema) {
    return {
      error: "Unsupported workspace type",
    };
  }

  const parsed = schema.safeParse(toUpdate);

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
