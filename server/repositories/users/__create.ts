import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Create a user and its owned data atomically
 *
 * @param toCreate - User row to create
 * @param runSettingsCreateTransaction - Settings creation callback
 * @return Created user or a repository error
 */
export default async function (
  toCreate: DbUser,
  runSettingsCreateTransaction: (tx: Transaction) => RepositoryResult<{
    success: true;
  }>,
): RepositoryResult<DbUser> {
  try {
    const user = await withDbRetry(() =>
      db.transaction(async (tx) => {
        const createdUser = await tx
          .insert(usersTable)
          .values(toCreate)
          .returning()
          .then((rows) => rows[0]);

        if (!createdUser) {
          throw CustomError.create({
            code: CustomError.codes.FATAL,
            message: "Unknown error when creating user",
          });
        }

        const settingsResult = await runSettingsCreateTransaction(tx);
        if (settingsResult.error) {
          throw settingsResult.error;
        }

        return createdUser;
      }),
    );

    return {
      data: user,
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
        case "23505": {
          return {
            error: {
              code: CustomError.codes.DUPLICATE,
              message: `User with username "${toCreate.username}" already exist`,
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
