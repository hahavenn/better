import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type {
  SpaceDataToCreate,
  SpaceFull,
} from "~~/shared/types/spaces/core.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import __create from "./__create.js";
import __spaceDuplicateAdapterMap from "./__duplicate/_.js";
import __getFullById from "./__getFullById.js";

/**
 * Duplicate space by id
 *
 * @description
 * The copy fully repeats the original (`name`, `description`, `type` and
 * its per-type content — type-specific `settings` and space values),
 * but gets a fresh `id` and fresh server-generated timestamps. The copy is
 * never pinned to the top of the spaces list — its `pinned` base setting is
 * always `false` — while deletion protection is copied. The per-type part of
 * the create data is built
 * by the space type's duplicate adapter (see `./__duplicate/_.js`) — a
 * space type without a registered adapter has no duplicate support and
 * duplicating it fails with a fatal error
 *
 * @param spaceId - id of space to duplicate
 *
 * @return created duplicate (full space object) or service error
 */
export default async function (spaceId: DbSpace["id"]): Promise<
  | {
      data: SpaceFull;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const originalResult = await __getFullById(spaceId);
  if (originalResult.error) {
    return {
      error: originalResult.error,
    };
  }

  const original = originalResult.data;

  const duplicateAdapter = __spaceDuplicateAdapterMap[original.type];
  if (!duplicateAdapter) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Fatal",
      }),
    };
  }

  const toCreate: SpaceDataToCreate[] = [
    {
      ...duplicateAdapter(original),
      baseSettings: {
        deleteRequiresPassword: original.baseSettings.deleteRequiresPassword,
        pinned: false,
      },
      createdAt: null,
      description: original.description,
      id: null,
      name: original.name,
      updatedAt: null,
      userId: original.userId,
    },
  ];

  const createResult = await __create(toCreate);
  const created = createResult.success[0];
  if (!created) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: createResult.failed[0]?.reason ?? "Fatal",
      }),
    };
  }

  const createdFullResult = await __getFullById(created.id);
  if (createdFullResult.error) {
    return {
      error: createdFullResult.error,
    };
  }

  return {
    data: createdFullResult.data,
  };
}
