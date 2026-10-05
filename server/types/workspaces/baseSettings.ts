import type { workspaceBaseSettingsTable } from "~~/server/db/schemas/workspaceBaseSettings.js";

/**
 * Base workspace settings row, shared by all workspace types
 */
export type DbWorkspaceBaseSettings =
  typeof workspaceBaseSettingsTable.$inferSelect;
