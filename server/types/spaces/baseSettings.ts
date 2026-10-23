import type { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";

/**
 * Base space settings row, shared by all space types
 */
export type DbSpaceBaseSettings = typeof spaceBaseSettingsTable.$inferSelect;
