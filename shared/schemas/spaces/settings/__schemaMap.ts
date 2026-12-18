import type z from "zod";

import type { SpaceType } from "~~/shared/types/spaces/core.js";
import type {
  SpaceSettingsByType,
  SpaceSettingsRegistry,
} from "~~/shared/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import NotesSettingsSchema from "./notes/_.js";

/**
 * Settings schemas registered by space type.
 *
 * @description A type without settings has no entry. Consumers use this map
 * only to select the type-owned schema and must not inspect its fields.
 */
const __spaceSettingsSchemaMap: SpaceSettingsRegistry<{
  [Type in SpaceType]: z.ZodType<SpaceSettingsByType[Type]>;
}> = {
  [SPACE_TYPES.NOTES]: NotesSettingsSchema,
};
export default __spaceSettingsSchemaMap;
