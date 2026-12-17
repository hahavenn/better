import { and, eq, sql } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

type UserCredentialsUpdate = Pick<DbUser, "updatedAt"> &
  Partial<Pick<DbUser, "password" | "username">>;

/**
 * Update user credentials and atomically increment the session version
 *
 * @param id - User id
 * @param sessionVersion - Session version expected by the caller
 * @param toUpdate - Credential fields and timestamp to update
 * @return Updated user or a conflict when another request changed the version
 */
export default async function (
  id: DbUser["id"],
  sessionVersion: DbUser["sessionVersion"],
  toUpdate: UserCredentialsUpdate,
): RepositoryResult<DbUser> {
  try {
    const user = await withDbRetry(() =>
      db
        .update(usersTable)
        .set({
          ...toUpdate,
          sessionVersion: sql`${usersTable.sessionVersion} + 1`,
        })
        .where(
          and(
            eq(usersTable.id, id),
            eq(usersTable.sessionVersion, sessionVersion),
          ),
        )
        .returning()
        .then((rows) => rows[0]),
    );

    if (!user) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "User credentials were changed by another request",
      });
    }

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

      if (error.cause.code === "23505") {
        return {
          error: {
            code: CustomError.codes.DUPLICATE,
            message: "Username is already in use",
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
