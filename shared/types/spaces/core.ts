import type z from "zod";

import type { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";
import type SpaceBaseSchema from "../../schemas/spaces/_.js";
import type __spaceFullSchemaMap from "../../schemas/spaces/__fullMap/_.js";
import type __spaceToCreateSchemaMap from "../../schemas/spaces/__toCreateMap/_.js";
import type __spaceToUpdateSettingsSchemaMap from "../../schemas/spaces/__toUpdateMap/_.js";
import type SpaceBaseSettingsToUpdateSchema from "../../schemas/spaces/baseSettings/toUpdate.js";
import type SpaceDeletionProtectionSchema from "../../schemas/spaces/deletionProtection.js";
import type SpacesGetQuerySchema from "../../schemas/spaces/getQuery.js";
import type SpaceToCreateSchema from "../../schemas/spaces/toCreate.js";
import type SpaceToDeleteSchema from "../../schemas/spaces/toDelete.js";
import type SpaceToUpdateSchema from "../../schemas/spaces/toUpdate.js";

export type SpaceType = (typeof SPACE_TYPES)[keyof typeof SPACE_TYPES];

export type SpaceBase = z.output<typeof SpaceBaseSchema>;

/**
 * Per-type part of the allowed data for creating spaces
 *
 * @description
 * Union of the per-type create schema outputs from the shared per-type
 * create map — the part of `SpaceDataToCreate` that varies between
 * space types (`type`, `settings`, `values`)
 */
export type SpacePerTypeDataToCreate = {
  [K in keyof typeof __spaceToCreateSchemaMap]: z.output<
    (typeof __spaceToCreateSchemaMap)[K]
  >;
}[keyof typeof __spaceToCreateSchemaMap];

/**
 * Allowed data for creating spaces
 *
 * @description
 * Base space fields come from the shared `toCreate` schema; per-type
 * parts (`type`, `settings`, `values`) are a union of per-type create
 * schemas from the create map
 */
export type SpaceDataToCreate = z.output<typeof SpaceToCreateSchema> &
  SpacePerTypeDataToCreate;

/**
 * Allowed data for updating spaces
 *
 * @description
 * Base space fields come from the shared `toUpdate` schema; `baseSettings`
 * is validated by the base settings partial schema (like `settings`, it is
 * validated separately from the base fields); `settings` is a union of
 * per-type settings schemas from the update settings map (types without a map
 * entry have no settings, so the key stays optional)
 */
export type SpaceDataToUpdate = z.output<typeof SpaceToUpdateSchema> & {
  // The mapped type adds `| undefined` to optional values explicitly: the
  // zod `.partial()` output carries it, and `exactOptionalPropertyTypes`
  // makes plain `Partial` incompatible with it
  baseSettings?: z.output<typeof SpaceBaseSettingsToUpdateSchema> | undefined;
  settings?:
    | {
        [K in keyof typeof __spaceToUpdateSettingsSchemaMap]: z.output<
          (typeof __spaceToUpdateSettingsSchemaMap)[K]
        >;
      }[keyof typeof __spaceToUpdateSettingsSchemaMap]
    | undefined;
};

export type SpaceDataToDelete = z.output<typeof SpaceToDeleteSchema>;

export type SpaceDeletionProtectionUpdate = z.output<
  typeof SpaceDeletionProtectionSchema
>;

/**
 * Creation of spaces with results
 */
export type SpacesCreationResult = {
  success: {
    id: z.infer<typeof SpaceBaseSchema>["id"];
    tempId: z.infer<typeof SpaceToCreateSchema>["tempId"];
  }[];
  failed: {
    tempId: z.infer<typeof SpaceToCreateSchema>["tempId"];
    reason: string;
  }[];
};

/**
 * Full space type
 */
export type SpaceFull = z.output<(typeof __spaceFullSchemaMap)[SpaceType]>;

/**
 * Filters to get spaces list
 */
export type SpacesGetFilters = z.output<typeof SpacesGetQuerySchema>;
