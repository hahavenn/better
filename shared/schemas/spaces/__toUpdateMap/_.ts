import type z from "zod";

import type { SpaceType } from "~~/shared/types/spaces/core.js";
import type {
  SpaceSettingsRegistry,
  SpaceSettingsUpdate,
} from "~~/shared/types/spaces/registrations.js";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpacesNotesSettingsToUpdateSchema from "./notes.ts";

const __registeredSettingsUpdateSchemas = {
  [SPACE_TYPES.NOTES]: SpacesNotesSettingsToUpdateSchema,
} satisfies SpaceSettingsRegistry<{
  [Type in SpaceType]: z.ZodType<SpaceSettingsUpdate<Type>>;
}>;

// Preserve the actual schemas' mutable fields while allowing absent lookups.
const __spaceToUpdateSettingsSchemaMap: SpaceSettingsRegistry<
  typeof __registeredSettingsUpdateSchemas
> = __registeredSettingsUpdateSchemas;
export default __spaceToUpdateSettingsSchemaMap;
