import type z from "zod";

import type { WORKSPACE_TYPES } from "~~/shared/constants/workspaces/types.js";
import type WorkspaceBaseSchema from "../../schemas/workspaces/_.js";
import type __workspaceFullSchemaMap from "../../schemas/workspaces/__fullMap/_.js";
import type __workspaceToCreateSchemaMap from "../../schemas/workspaces/__toCreateMap/_.js";
import type __workspaceToUpdateSettingsSchemaMap from "../../schemas/workspaces/__toUpdateMap/_.js";
import type WorkspacesGetQuerySchema from "../../schemas/workspaces/getQuery.js";
import type WorkspaceToCreateSchema from "../../schemas/workspaces/toCreate.js";
import type WorkspaceToUpdateSchema from "../../schemas/workspaces/toUpdate.js";
import type { WorkspaceBaseSettings } from "./baseSettings.js";

export type WorkspaceType =
  (typeof WORKSPACE_TYPES)[keyof typeof WORKSPACE_TYPES];

export type WorkspaceBase = z.output<typeof WorkspaceBaseSchema>;

/**
 * Per-type part of the allowed data for creating workspaces
 *
 * @description
 * Union of the per-type create schema outputs from the shared per-type
 * create map — the part of `WorkspaceDataToCreate` that varies between
 * workspace types (`type`, `settings`, `values`)
 */
export type WorkspacePerTypeDataToCreate = {
  [K in keyof typeof __workspaceToCreateSchemaMap]: z.output<
    (typeof __workspaceToCreateSchemaMap)[K]
  >;
}[keyof typeof __workspaceToCreateSchemaMap];

/**
 * Allowed data for creating workspaces
 *
 * @description
 * Base workspace fields come from the shared `toCreate` schema; per-type
 * parts (`type`, `settings`, `values`) are a union of per-type create
 * schemas from the create map
 */
export type WorkspaceDataToCreate = z.output<typeof WorkspaceToCreateSchema> &
  WorkspacePerTypeDataToCreate;

/**
 * Allowed data for updating workspaces
 *
 * @description
 * Base workspace fields come from the shared `toUpdate` schema; `baseSettings`
 * is validated by the base settings partial schema (like `settings`, it is
 * validated separately from the base fields); `settings` is a union of
 * per-type settings schemas from the update settings map (types without a map
 * entry have no settings, so the key stays optional)
 */
export type WorkspaceDataToUpdate = z.output<typeof WorkspaceToUpdateSchema> & {
  // The mapped type adds `| undefined` to optional values explicitly: the
  // zod `.partial()` output carries it, and `exactOptionalPropertyTypes`
  // makes plain `Partial` incompatible with it
  baseSettings?:
    | {
        [K in keyof WorkspaceBaseSettings]?:
          | WorkspaceBaseSettings[K]
          | undefined;
      }
    | undefined;
  settings?:
    | {
        [K in keyof typeof __workspaceToUpdateSettingsSchemaMap]: z.output<
          (typeof __workspaceToUpdateSettingsSchemaMap)[K]
        >;
      }[keyof typeof __workspaceToUpdateSettingsSchemaMap]
    | undefined;
};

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
