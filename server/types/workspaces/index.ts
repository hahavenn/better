import type { workspacesTable } from "~~/server/db/schemas/workspaces.js";
import type { DbWorkspaceBaseSettings } from "./baseSettings.js";

export type DbWorkspace = typeof workspacesTable.$inferSelect;

/**
 * Workspace with its base settings, as returned by the workspaces list
 * query (joined `workspace_base_settings` table)
 *
 * @description
 * The service `workspaceId` column of the settings row is not part of the
 * joined `baseSettings` (it is not part of the API response either)
 */
export type DbWorkspaceWithBaseSettings = DbWorkspace & {
  baseSettings: Omit<DbWorkspaceBaseSettings, "workspaceId">;
};
