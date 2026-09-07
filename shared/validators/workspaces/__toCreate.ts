import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

import __workspaceToCreateSchemaMap from "~~/shared/schemas/workspaces/__toCreateMap/_.js";

/**
 * Validate workspace to create
 * @param workspace workspace to create
 */
export default function (
  workspace: unknown,
): ValidatorResult<WorkspaceDataToCreate> {
  const type = WorkspacesHelper.getType(workspace);
  if (!type) {
    return {
      error: "Incorrect workspace type",
    };
  }

  const schema = __workspaceToCreateSchemaMap[type];
  // A workspace type may be registered in constants, but its schema map
  // entry may be missing (e.g. a plugin type without a registered schema)
  if (!schema) {
    return {
      error: "Unsupported workspace type",
    };
  }

  const parsed = schema.safeParse(workspace);

  if (!(parsed.success && parsed.data)) {
    return {
      error:
        parsed.error?.issues[0]?.message ??
        "Incorrect workspace data to create",
    };
  }

  if (parsed.data.updatedAt !== null && parsed.data.createdAt === null) {
    return {
      error: "Cannot specify updatedAt without createdAt",
    };
  }

  return {
    data: parsed.data,
  };
}
