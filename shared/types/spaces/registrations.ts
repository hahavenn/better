import type z from "zod";

import type { SpaceBase, SpaceFull, SpaceType } from "./core.js";

/**
 * Required full schemas with matching discriminators and stable data keys.
 *
 * @description
 * Every registered type supplies the common envelope and its own opaque
 * settings and values. The concrete schemas retain their inferred outputs.
 */
export type SpaceTypeSchemaMap = {
  [Type in SpaceType]: z.ZodType<
    SpaceBase & {
      type: Type;
      settings: unknown;
      values: unknown;
    }
  >;
};

/**
 * Settings inferred from each type's full schema.
 *
 * @description
 * A null settings output means the type has no persisted settings. This
 * derived map determines applicability without a second support flag.
 */
export type SpaceSettingsByType = {
  [Type in SpaceType]: Extract<
    SpaceFull,
    {
      type: Type;
    }
  >["settings"];
};

/**
 * Required creation schemas sharing the full entity's settings contract.
 *
 * @description
 * Creation declares every type and its complete settings while the owning
 * schema determines the shape of initial values.
 */
export type SpaceCreationSchemaMap = {
  [Type in SpaceType]: z.ZodType<{
    type: Type;
    settings: SpaceSettingsByType[Type];
    values: unknown;
  }>;
};

/**
 * Registrations required exactly for types with persisted settings.
 *
 * @description
 * Full schemas determine applicability: settings objects require an entry,
 * while settings: null forbids one. Optional never keys allow consumers to
 * look up any SpaceType without accepting missing required registrations.
 *
 * @template Entries - The owning layer's entry contract for every type
 */
export type SpaceSettingsRegistry<
  Entries extends Partial<Record<SpaceType, unknown>>,
> = {
  [Type in SpaceType as SpaceSettingsByType[Type] extends null
    ? never
    : Type]: Type extends keyof Entries ? Entries[Type] : never;
} & {
  [Type in SpaceType as SpaceSettingsByType[Type] extends null
    ? Type
    : never]?: never;
};

/**
 * Partial settings shape used to check update registrations.
 *
 * @description
 * This is an upper bound derived from full settings. The actual update
 * schemas determine which fields are mutable and retain their own outputs.
 * Explicit undefined matches Zod's partial-input contract.
 *
 * @template Type - The space type whose settings are updated
 */
export type SpaceSettingsUpdate<Type extends SpaceType> = {
  [Key in keyof NonNullable<SpaceSettingsByType[Type]>]?:
    | NonNullable<SpaceSettingsByType[Type]>[Key]
    | undefined;
};
