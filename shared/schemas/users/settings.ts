import z from "zod";

import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.js";

import DateTimePreferencesSchema from "./dateTimePreferences.js";
import ThemePaletteSchema from "./themePalette.js";

const UserSettingsSchema = z.strictObject({
  acknowledgedSpaceCreationTutorial: z.boolean(),
  acknowledgedSpaceTutorials: z
    .array(z.enum(SPACE_TYPES_TUPLE))
    .max(SPACE_TYPES_TUPLE.length)
    .refine(
      (spaceTypes) => new Set(spaceTypes).size === spaceTypes.length,
      "Acknowledged space tutorials must be unique",
    ),
  animationsDisabled: z.boolean(),
  dateFormat: DateTimePreferencesSchema.shape.dateFormat,
  infoToastsEnabled: z.boolean(),
  relativeDatesEnabled: DateTimePreferencesSchema.shape.relativeDatesEnabled,
  successToastsEnabled: z.boolean(),
  themePalette: ThemePaletteSchema,
  timeFormat: DateTimePreferencesSchema.shape.timeFormat,
  timeSecondsEnabled: DateTimePreferencesSchema.shape.timeSecondsEnabled,
  timeZone: DateTimePreferencesSchema.shape.timeZone,
  uploadsAutoExpandEnabled: z.boolean(),
  weekStartsOn: DateTimePreferencesSchema.shape.weekStartsOn,
});
export default UserSettingsSchema;
