import type z from "zod";

import type { WorkspaceType } from "~~/shared/types/workspaces/core.js";

import { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";

import NotesSettingsSchema from "./notes/_.js";

/**
 * Settings schemas registered by workspace type.
 *
 * @description A type without settings has no entry. Consumers use this map
 * only to select the type-owned schema and must not inspect its fields.
 */
const __workspaceSettingsSchemaMap: Partial<Record<WorkspaceType, z.ZodType>> =
  {
    [WORKSPACE_TYPES.NOTES]: NotesSettingsSchema,
  };
export default __workspaceSettingsSchemaMap;
