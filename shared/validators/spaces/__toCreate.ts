import z from "zod";

import type { SpaceDataToCreate } from "~~/shared/types/spaces/core.js";
import type { ValidatorResult } from "~~/shared/types/validators.js";

import { REQUIRE_CREATION_PROTECTION } from "~~/shared/constants/spaces/creationPolicy.js";

import SpacesHelper from "~~/shared/helpers/spaces/index.js";

import __spaceToCreateSchemaMap from "~~/shared/schemas/spaces/__toCreateMap/_.js";
import SpaceToCreateSchema from "~~/shared/schemas/spaces/toCreate.js";

/**
 * Validate space to create
 *
 * @description
 * Two-step validation: base space fields are parsed by the shared
 * `toCreate` schema (with per-type keys passed through as unknown to keep
 * the strict object cutting unknown keys), then per-type parts (`type`,
 * `settings`, `values`) — by the per-type schema from the create map.
 * Unlike update, creation requires a registered per-type schema: per-type
 * parts are mandatory. Types requiring deletion protection must enable
 * it in the base settings before creation.
 *
 * @param space - Untrusted space creation payload
 * @return Validated space or the first applicable validation error
 */
export default function (space: unknown): ValidatorResult<SpaceDataToCreate> {
  const type = SpacesHelper.getType(space);
  if (!type) {
    return {
      error: "Incorrect space type",
    };
  }

  const perTypeSchema = __spaceToCreateSchemaMap[type];
  // A space type may be registered in constants, but its schema map
  // entry may be missing (e.g. a plugin type without a registered schema)
  if (!perTypeSchema) {
    return {
      error: "Unsupported space type",
    };
  }

  const baseParsed = SpaceToCreateSchema.extend({
    // `optional()` is required: in zod v4 `z.unknown()` is not optional-in,
    // an absent key would fail with a nonoptional issue instead of the
    // per-type schema error
    settings: z.unknown().optional(),
    type: z.unknown().optional(),
    values: z.unknown().optional(),
  }).safeParse(space);

  if (!baseParsed.success) {
    return {
      error:
        baseParsed.error?.issues[0]?.message ??
        "Incorrect space data to create",
    };
  }

  const {
    type: spaceType,
    settings,
    values,
    ...spaceToCreate
  } = baseParsed.data;

  if (
    REQUIRE_CREATION_PROTECTION[type] &&
    !spaceToCreate.baseSettings.deleteRequiresPassword
  ) {
    return {
      error: "Deletion protection required",
    };
  }

  const perTypeParsed = perTypeSchema.safeParse({
    type: spaceType,
    settings,
    values,
  });

  if (!(perTypeParsed.success && perTypeParsed.data)) {
    return {
      error:
        perTypeParsed.error?.issues[0]?.message ??
        "Incorrect space data to create",
    };
  }

  if (spaceToCreate.updatedAt !== null && spaceToCreate.createdAt === null) {
    return {
      error: "Cannot specify updatedAt without createdAt",
    };
  }

  return {
    data: {
      ...spaceToCreate,
      ...perTypeParsed.data,
    },
  };
}
