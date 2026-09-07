import z from "zod";

import type { ValidatorResult } from "~~/shared/types/validators.js";
import type {
  WorkspaceBase,
  WorkspaceDataToUpdate,
  WorkspaceType,
} from "~~/shared/types/workspaces/core.js";

import __workspaceToUpdateSettingsSchemaMap from "~~/shared/schemas/workspaces/__toUpdateMap/_.js";
import WorkspaceToUpdateSchema from "~~/shared/schemas/workspaces/toUpdate.js";

/**
 * Validate workspace to update
 *
 * @description
 * Two-step validation: base workspace fields are parsed by the shared
 * `toUpdate` schema (with `settings` passed through as unknown to keep the
 * strict object cutting unknown keys), then `settings` — if present — is
 * validated by the per-type settings schema from the update settings map.
 * A type without a map entry has no settings: base fields are still
 * updatable, but a passed `settings` is an error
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
  const baseParsed = WorkspaceToUpdateSchema.extend({
    // `optional()` is required: in zod v4 `z.unknown()` is not optional-in,
    // an absent key would fail with a nonoptional issue
    settings: z.unknown().optional(),
  }).safeParse(toUpdate);

  if (!baseParsed.success) {
    return {
      error:
        baseParsed.error?.issues[0]?.message ??
        "Incorrect workspace data to update",
    };
  }

  const { settings, ...workspaceToUpdate } = baseParsed.data;

  let validatedSettings: WorkspaceDataToUpdate["settings"];
  if (settings !== undefined) {
    const settingsSchema = __workspaceToUpdateSettingsSchemaMap[type];
    // A type without a settings map entry has no settings at all
    if (!settingsSchema) {
      return {
        error: "Workspace type has no settings",
      };
    }

    const settingsParsed = settingsSchema.safeParse(settings);
    if (!settingsParsed.success) {
      return {
        error:
          settingsParsed.error?.issues[0]?.message ??
          "Incorrect workspace settings to update",
      };
    }

    validatedSettings = settingsParsed.data;
  }

  if (
    Object.keys(workspaceToUpdate).length === 0 &&
    validatedSettings === undefined
  ) {
    return {
      error: "No data to update",
    };
  }

  if (workspaceToUpdate.afterId === workspaceId) {
    return {
      error: "Workspace's after id can't be same as workspaceId itself",
    };
  }

  return {
    data: {
      ...workspaceToUpdate,
      ...(validatedSettings === undefined
        ? {}
        : {
            settings: validatedSettings,
          }),
    },
  };
}
