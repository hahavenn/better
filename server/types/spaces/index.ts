import type { spacesTable } from "~~/server/db/schemas/spaces.js";
import type { DbSpaceBaseSettings } from "./baseSettings.js";

export type DbSpace = typeof spacesTable.$inferSelect;

/**
 * Space with its base settings, as returned by the spaces list
 * query (joined `space_base_settings` table)
 *
 * @description
 * The service `spaceId` column of the settings row is not part of the
 * joined `baseSettings` (it is not part of the API response either)
 */
export type DbSpaceWithBaseSettings = DbSpace & {
  baseSettings: Omit<DbSpaceBaseSettings, "spaceId">;
};
