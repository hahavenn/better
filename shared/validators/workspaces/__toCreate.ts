import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

import __workspaceToCreateSchemaMap from "~~/shared/schemas/workspaces/__toCreateMap.js";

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
