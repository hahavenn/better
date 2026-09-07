import type z from "zod";

import type { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import type WorkspaceBaseSchema from "../../schemas/workspaces/_.js";
import type __workspaceFullSchemaMap from "../../schemas/workspaces/__fullMap/_.js";
import type __workspaceToCreateSchemaMap from "../../schemas/workspaces/__toCreateMap/_.js";
import type __workspaceToUpdateSchemaMap from "../../schemas/workspaces/__toUpdateMap/_.js";
import type WorkspacesGetQuerySchema from "../../schemas/workspaces/getQuery.js";
import type WorkspaceToCreateSchema from "../../schemas/workspaces/toCreate.js";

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
export type WorkspaceDataToUpdate = z.output<
  (typeof __workspaceToUpdateSchemaMap)[WorkspaceType]
>;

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
 * Workspace with its type-specific settings (without `values`)
 */
export type WorkspaceWithSettings = {
  [K in WorkspaceType]: Omit<
    z.output<(typeof __workspaceFullSchemaMap)[K]>,
    "values"
  >;
}[WorkspaceType];

/**
 * Filters to get workspaces list
 */
export type WorkspacesGetFilters = z.output<typeof WorkspacesGetQuerySchema>;
