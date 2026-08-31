import { eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Get user data by provided `username`
 */
export default async function (
  username: DbUser["username"],
): RepositoryResult<DbUser>;
export default async function (
  username: DbUser["username"],
  toReturn: [
    keyof DbUser,
    ...(keyof DbUser)[],
  ],
): RepositoryResult<Partial<DbUser>>;
export default async function (
  username: DbUser["username"],
  toReturn?: [
    keyof DbUser,
    ...(keyof DbUser)[],
  ],
): RepositoryResult<DbUser | Partial<DbUser>> {
  try {
    const toReturnFields = toReturn
      ? Object.fromEntries(
          toReturn.map((f) => [
            f,
            usersTable[f],
          ]),
        )
      : undefined;

    const user = await withDbRetry(() =>
      (toReturnFields ? db.select(toReturnFields) : db.select())
        .from(usersTable)
        .where(eq(usersTable.username, username))
        .then((r) => r[0]),
    );

    if (!user) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: `User with provided username '${username}' doesn't exist`,
      });
    }

    if (toReturn) {
      return {
        data: user as DbUser,
      };
    }

    return {
      data: user as Partial<DbUser>,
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
