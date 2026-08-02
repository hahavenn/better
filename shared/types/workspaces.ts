import type z from "zod";

import type { WORKSPACE_TYPES } from "../constants/workspaces.js";
import type WorkspaceBaseSchema from "../schemas/workspaces/_.js";
import type __workspaceFullSchemaMap from "../schemas/workspaces/__fullMap.js";
import type __workspaceToCreateSchemaMap from "../schemas/workspaces/__toCreateMap.js";
import type WorkspacesGetQuerySchema from "../schemas/workspaces/getQuery.js";
import type WorkspaceToCreateSchema from "../schemas/workspaces/toCreate.js";
import type WorkspaceToUpdateSchema from "../schemas/workspaces/toUpdate.js";

export type WorkspaceType =
  (typeof WORKSPACE_TYPES)[keyof typeof WORKSPACE_TYPES];

export type WorkspaceBase = z.output<typeof WorkspaceBaseSchema>;

/**
 * Allowed data for creating workspaces
 */
export type WorkspaceDataToCreate = z.output<
  (typeof __workspaceToCreateSchemaMap)[WorkspaceType]
>;

/**
 * Allowed data for updating workspaces
 */
export type WorkspaceDataToUpdate = z.output<typeof WorkspaceToUpdateSchema>;

/**
 * Creation of workspaces with results
 */
export type WorkspacesCreationResult = {
  success: {
    id: z.infer<typeof WorkspaceBaseSchema>["id"];
    tempId: z.infer<typeof WorkspaceToCreateSchema>["tempId"];
  }[];
  failed: {
    tempId: z.infer<typeof WorkspaceToCreateSchema>["tempId"];
    reason: string;
  }[];
};

/**
 * Full workspace type
 */
export type WorkspaceFull = z.output<
  (typeof __workspaceFullSchemaMap)[WorkspaceType]
>;

/**
 * Filters to get workspaces list
 */
export type WorkspacesGetFilters = z.output<typeof WorkspacesGetQuerySchema>;
