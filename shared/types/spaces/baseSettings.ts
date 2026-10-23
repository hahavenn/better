import type z from "zod";

import type SpaceBaseSettingsSchema from "~~/shared/schemas/spaces/baseSettings/_.js";

/**
 * Base space settings, shared by all space types
 */
export type SpaceBaseSettings = z.output<typeof SpaceBaseSettingsSchema>;
