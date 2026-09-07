import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { WorkspaceBase } from "~~/shared/types/workspaces/core.js";

import WorkspaceIdSchema from "~~/shared/schemas/workspaces/_id.js";

/**
 * Validate workspace id
 *
 * @param workspaceId workspaceId to validate
 */
export default function (
  workspaceId: unknown,
): ValidatorResult<WorkspaceBase["id"]> {
  const parsed = WorkspaceIdSchema.safeParse(workspaceId);

  if (!(parsed.success && parsed.data)) {
    return {
      error: parsed.error?.issues[0]?.message ?? "Incorrect workspace id",
    };
  }

  return {
    data: parsed.data,
  };
}
