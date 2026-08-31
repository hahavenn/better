import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Create user
 */
export default async function (toCreate: DbUser): RepositoryResult<DbUser> {
  try {
    const user = await withDbRetry(() =>
      db
        .insert(usersTable)
        .values(toCreate)
        .returning()
        .then((r) => r[0]),
    );

    if (!user) {
      throw CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Unknown error when creating user",
      });
    }

    return {
      data: user,
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }

    if (isSQLiteError(error)) {
      switch (error.cause.code) {
        case "SQLITE_BUSY": {
          return {
            error: {
              code: CustomError.codes.RETRY,
              message: "Try again later",
            },
          };
        }
        case "SQLITE_CONSTRAINT": {
          return {
            error: {
              code: CustomError.codes.DUPLICATE,
              message: `User with username "${toCreate.username}" already exist`,
            },
          };
        }
        default: {
          logger(error.cause.code, {
            type: LOG_TYPES.SQLITE,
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
