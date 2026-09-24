import type z from "zod";

import type WorkspaceBaseSettingsSchema from "~~/shared/schemas/workspaces/baseSettings/_.js";

/**
 * Base workspace settings, shared by all workspace types
 */
export type WorkspaceBaseSettings = z.output<
  typeof WorkspaceBaseSettingsSchema
>;
