import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { SpaceFull, SpaceType } from "~~/shared/types/spaces/core.js";
import type {
  SpaceSettingsByType,
  SpaceSettingsRegistry,
  SpaceSettingsUpdate,
} from "~~/shared/types/spaces/registrations.js";

type __SettingsRecord<Type extends SpaceType> = NonNullable<
  SpaceSettingsByType[Type]
> & {
  spaceId: DbSpace["id"];
};

/**
 * Persistence adapters required by the full schemas' settings contracts.
 *
 * @description
 * Types with settings must persist and retrieve their declared fields.
 * Types whose settings are null cannot register a settings repository.
 */
export type SpaceSettingsRepositoryMap = SpaceSettingsRegistry<{
  [Type in SpaceType]: {
    getBySpaceId: (
      spaceId: DbSpace["id"],
    ) => RepositoryResult<__SettingsRecord<Type>>;
    getBySpaceIds?: (
      spaceIds: DbSpace["id"][],
    ) => RepositoryResult<__SettingsRecord<Type>[]>;
    runCreateTransaction: (
      tx: Transaction,
      settings: __SettingsRecord<Type>,
    ) => RepositoryResult<{
      success: true;
    }>;
    runUpdateBySpaceIdTransaction: (
      tx: Transaction,
      spaceId: DbSpace["id"],
      settings: SpaceSettingsUpdate<Type>,
    ) => RepositoryResult<{
      success: true;
    }>;
  };
}>;

/**
 * Required getters returning each type's declared full values.
 *
 * @description
 * Even types with empty values provide a getter. This keeps retrieval
 * complete without making the common service construct type-owned data.
 */
export type SpaceValuesGetterMap = {
  [Type in SpaceType]: (spaceId: DbSpace["id"]) => RepositoryResult<
    Extract<
      SpaceFull,
      {
        type: Type;
      }
    >["values"]
  >;
};
