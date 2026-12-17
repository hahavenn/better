import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spacesTable } from "~~/server/db/schemas/spaces.js";

import db from "~~/server/db/index.js";

/**
 * Get space data (without values) by id
 *
 * @param toReturn list of fields to return
 */
export default async function (id: DbSpace["id"]): RepositoryResult<DbSpace>;
export default async function (
  id: DbSpace["id"],
  toReturn: [
    keyof DbSpace,
    ...(keyof DbSpace)[],
  ],
): RepositoryResult<Partial<DbSpace> | undefined>;
export default async function (
  id: DbSpace["id"],
  toReturn?: [
    keyof DbSpace,
    ...(keyof DbSpace)[],
  ],
): RepositoryResult<DbSpace | Partial<DbSpace> | undefined> {
  try {
    const toReturnFields = toReturn
      ? Object.fromEntries(
          toReturn.map((f) => [
            f,
            spacesTable[f],
          ]),
        )
      : undefined;

    const space = await withDbRetry(() =>
      (toReturnFields ? db.select(toReturnFields) : db.select())
        .from(spacesTable)
        .where(eq(spacesTable.id, id))
        .then((r) => r[0]),
    );

    if (!space) {
      throw CustomError.create({
        code: "notFound",
        message: "Space not found",
      });
    }

    if (toReturn) {
      return {
        data: space as DbSpace | undefined,
      };
    }

    return {
      data: space as Partial<DbSpace> | undefined,
    };
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
      };
    }
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isPostgreSQLError(error)) {
      switch (error.cause.code) {
        case "40001":
        case "40P01": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.DATABASE,
          });
          return {
            error: {
              code: CustomError.codes.FATAL,
              message: "Fatal",
            },
          };
        }
      }
    }

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
