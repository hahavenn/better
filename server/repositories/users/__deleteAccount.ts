import { and, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Atomically delete a user and all data owned by that user
 *
 * @param id - User id to delete
 * @param sessionVersion - Version verified with the submitted credentials
 * @return Successful deletion result or a repository error
 */
export default async function (
  id: DbUser["id"],
  sessionVersion: DbUser["sessionVersion"],
): RepositoryResult<{
  success: true;
}> {
  try {
    const deleted = await withDbRetry(() =>
      db
        .delete(usersTable)
        .where(
          and(
            eq(usersTable.id, id),
            eq(usersTable.sessionVersion, sessionVersion),
          ),
        )
        .returning({
          id: usersTable.id,
        })
        .then((rows) => rows[0]),
    );

    if (!deleted) {
      throw CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "User credentials changed during account deletion",
      });
    }

    return {
      data: {
        success: true,
      },
    };
  } catch (error) {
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
      return {
        error: {
          code: CustomError.codes.FATAL,
          message: "Fatal",
        },
      };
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
