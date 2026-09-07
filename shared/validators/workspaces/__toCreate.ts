import z from "zod";

import type { ValidatorResult } from "~~/shared/types/validators.js";
import type { WorkspaceDataToCreate } from "~~/shared/types/workspaces/core.js";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

import __workspaceToCreateSchemaMap from "~~/shared/schemas/workspaces/__toCreateMap/_.js";
import WorkspaceToCreateSchema from "~~/shared/schemas/workspaces/toCreate.js";

/**
 * Validate workspace to create
 *
 * @description
 * Two-step validation: base workspace fields are parsed by the shared
 * `toCreate` schema (with per-type keys passed through as unknown to keep
 * the strict object cutting unknown keys), then per-type parts (`type`,
 * `settings`, `values`) — by the per-type schema from the create map.
 * Unlike update, creation requires a registered per-type schema: per-type
 * parts are mandatory
 *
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

  const perTypeSchema = __workspaceToCreateSchemaMap[type];
  // A workspace type may be registered in constants, but its schema map
  // entry may be missing (e.g. a plugin type without a registered schema)
  if (!perTypeSchema) {
    return {
      error: "Unsupported workspace type",
    };
  }

  const baseParsed = WorkspaceToCreateSchema.extend({
    // `optional()` is required: in zod v4 `z.unknown()` is not optional-in,
    // an absent key would fail with a nonoptional issue instead of the
    // per-type schema error
    settings: z.unknown().optional(),
    type: z.unknown().optional(),
    values: z.unknown().optional(),
  }).safeParse(workspace);

  if (!baseParsed.success) {
    return {
      error:
        baseParsed.error?.issues[0]?.message ??
        "Incorrect workspace data to create",
    };
  }

  const {
    type: workspaceType,
    settings,
    values,
    ...workspaceToCreate
  } = baseParsed.data;

  const perTypeParsed = perTypeSchema.safeParse({
    type: workspaceType,
    settings,
    values,
  });

  if (!(perTypeParsed.success && perTypeParsed.data)) {
    return {
      error:
        perTypeParsed.error?.issues[0]?.message ??
        "Incorrect workspace data to create",
    };
  }

  if (
    workspaceToCreate.updatedAt !== null &&
    workspaceToCreate.createdAt === null
  ) {
    return {
      error: "Cannot specify updatedAt without createdAt",
    };
  }

  return {
    data: {
      ...workspaceToCreate,
      ...perTypeParsed.data,
    },
  };
}
