import z from "zod";

import type {
  SpaceDataToUpdate,
  SpaceType,
} from "~~/shared/types/spaces/core.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import __spaceToUpdateSettingsSchemaMap from "~~/shared/schemas/spaces/__toUpdateMap/_.js";
import SpaceBaseSettingsToUpdateSchema from "~~/shared/schemas/spaces/baseSettings/toUpdate.js";
import SpaceToUpdateSchema from "~~/shared/schemas/spaces/toUpdate.js";

/**
 * Validate space to update
 *
 * @description
 * Two-step validation: base space fields are parsed by the shared
 * `toUpdate` schema (with `settings` and `baseSettings` passed through as
 * unknown to keep the strict object cutting unknown keys), then `settings` —
 * if present — is validated by the per-type settings schema from the update
 * settings map, and `baseSettings` — if present — by the base settings
 * partial schema. A type without a map entry has no settings: base fields are
 * still updatable, but a passed `settings` is an error
 *
 * @param toUpdate space to update
 * @param type type of space to update
 */
export default function (
  toUpdate: unknown,
  type: SpaceType,
): ValidatorResult<SpaceDataToUpdate> {
  const baseParsed = SpaceToUpdateSchema.extend({
    // `optional()` is required: in zod v4 `z.unknown()` is not optional-in,
    // an absent key would fail with a nonoptional issue
    baseSettings: z.unknown().optional(),
    settings: z.unknown().optional(),
  }).safeParse(toUpdate);

  if (!baseParsed.success) {
    return {
      error:
        baseParsed.error?.issues[0]?.message ??
        "Incorrect space data to update",
    };
  }

  const { baseSettings, settings, ...spaceToUpdate } = baseParsed.data;

  const baseSettingsParsed =
    baseSettings === undefined
      ? undefined
      : SpaceBaseSettingsToUpdateSchema.safeParse(baseSettings);
  if (baseSettingsParsed && !baseSettingsParsed.success) {
    return {
      error:
        baseSettingsParsed.error?.issues[0]?.message ??
        "Incorrect space base settings to update",
    };
  }
  const validatedBaseSettings = baseSettingsParsed?.data;

  if (
    spaceToUpdate.archivedAt !== undefined &&
    validatedBaseSettings?.pinned !== undefined
  ) {
    return {
      error: "Change archive state and pinning separately",
    };
  }

  let validatedSettings: SpaceDataToUpdate["settings"];
  if (settings !== undefined) {
    const settingsSchema = __spaceToUpdateSettingsSchemaMap[type];
    // A type without a settings map entry has no settings at all
    if (!settingsSchema) {
      return {
        error: "Space type has no settings",
      };
    }

    const settingsParsed = settingsSchema.safeParse(settings);
    if (!settingsParsed.success) {
      return {
        error:
          settingsParsed.error?.issues[0]?.message ??
          "Incorrect space settings to update",
      };
    }

    validatedSettings = settingsParsed.data;
  }

  if (
    Object.keys(spaceToUpdate).length === 0 &&
    validatedSettings === undefined &&
    validatedBaseSettings === undefined
  ) {
    return {
      error: "No data to update",
    };
  }

  return {
    data: {
      ...spaceToUpdate,
      ...(validatedBaseSettings === undefined
        ? {}
        : {
            baseSettings: validatedBaseSettings,
          }),
      ...(validatedSettings === undefined
        ? {}
        : {
            settings: validatedSettings,
          }),
    },
  };
}
