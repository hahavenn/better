import { eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Get user data by id
 *
 * @param id - User id
 * @param toReturn - Optional fields to select
 * @return Repository result containing the selected user data
 */
export default async function (
  id: DbUser["id"],
  toReturn: [
    keyof DbUser,
    ...(keyof DbUser)[],
  ],
): RepositoryResult<Partial<DbUser>> {
  try {
    const toReturnFields = Object.fromEntries(
      toReturn.map((field) => [
        field,
        usersTable[field],
      ]),
    );

    const user = await withDbRetry(() =>
      db
        .select(toReturnFields)
        .from(usersTable)
        .where(eq(usersTable.id, id))
        .then((rows) => rows[0]),
    );

    if (!user) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: `User with id '${id}' doesn't exist`,
      });
    }

    return {
      data: user as Partial<DbUser>,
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
      if (
        [
          "40001",
          "40P01",
        ].includes(error.cause.code)
      ) {
        return {
          error: {
            code: CustomError.codes.RETRY,
            message: "Try again later",
          },
        };
      }

      logger(error.cause.code, {
        type: LOG_TYPES.DATABASE,
      });
    } else {
      logger(error);
    }

    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
