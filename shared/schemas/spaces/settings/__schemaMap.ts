import type z from "zod";

import type { SpaceType } from "~~/shared/types/spaces/core.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import NotesSettingsSchema from "./notes/_.js";

/**
 * Settings schemas registered by space type.
 *
 * @description A type without settings has no entry. Consumers use this map
 * only to select the type-owned schema and must not inspect its fields.
 */
const __spaceSettingsSchemaMap: Partial<Record<SpaceType, z.ZodType>> = {
  [SPACE_TYPES.NOTES]: NotesSettingsSchema,
};
export default __spaceSettingsSchemaMap;
