import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { SpaceFull } from "~~/shared/types/spaces/core.js";

import BaseSettingsRepository from "~~/server/repositories/spaces/baseSettings/index.js";
import SpacesRepository from "~~/server/repositories/spaces/index.js";
import __settingsRepositoryMap from "~~/server/repositories/spaces/settings/_.js";
import __getValuesBySpaceId from "~~/server/repositories/spaces/values/__getValuesBySpaceId.js";

import __extractSettings from "./__extractSettings.js";

/**
 * Get full info about space by `spaceId`
 *
 * @description
 * Base space settings are shared by all types and always present under
 * the `baseSettings` key. Type-specific space settings are optional:
 * only space types with a registered settings repository fetch and merge
 * their settings. Each values adapter chooses which content can be returned
 * through this common endpoint.
 *
 * @param spaceId - Parent ID checked by the caller
 * @return Full space with type-specific values or a service error
 */
export default async function (spaceId: DbSpace["id"]): Promise<
  | {
      error: CustomErrorType;
      data?: never;
    }
  | {
      data: SpaceFull;
      error?: never;
    }
> {
  const spaceGetResult = await SpacesRepository.getById(spaceId);
  if (spaceGetResult.error) {
    return {
      error: spaceGetResult.error,
    };
  }

  const baseSettingsResult = await BaseSettingsRepository.getBySpaceId(
    spaceGetResult.data.id,
  );
  if (baseSettingsResult.error) {
    return {
      error: baseSettingsResult.error,
    };
  }

  const settingsRepository = __settingsRepositoryMap[spaceGetResult.data.type];
  const settingsResult = settingsRepository
    ? await settingsRepository.getBySpaceId(spaceGetResult.data.id)
    : undefined;
  if (settingsResult?.error) {
    return {
      error: settingsResult.error,
    };
  }

  // @todo move to separate
  const values = await __getValuesBySpaceId[spaceGetResult.data.type](
    spaceGetResult.data.id,
  );
  if (values.error) {
    return {
      error: values.error,
    };
  }

  return {
    data: {
      ...spaceGetResult.data,
      // Base settings always live under the `baseSettings` key and are always
      // present (`spaceId` is a service column and is not merged)
      baseSettings: __extractSettings(baseSettingsResult.data),
      // Settings always live under the `settings` key: an object for types
      // with settings, `null` for types without - no key flickering
      // (`spaceId` is a service column and is not merged)
      settings: settingsResult ? __extractSettings(settingsResult.data) : null,
      values: values.data,
      // Space types with a settings getter always have their settings row,
      // types without one don't add settings fields - the result always
      // matches the space type's full schema
    } as SpaceFull,
  };
}
