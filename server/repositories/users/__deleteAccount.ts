import { and, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spacesTable } from "~~/server/db/schemas/spaces.js";
import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Atomically delete a user and all data owned by that user
 *
 * @description
 * Lock the verified user before deleting anything. Remove owned spaces first
 * so their cascades release file references, then delete the user and let
 * remaining ownership cascades remove files and settings. A failure rolls
 * back the entire transaction.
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
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const [user] = await tx
          .select({
            id: usersTable.id,
          })
          .from(usersTable)
          .where(
            and(
              eq(usersTable.id, id),
              eq(usersTable.sessionVersion, sessionVersion),
            ),
          )
          .for("update");
        if (!user) {
          throw CustomError.create({
            code: CustomError.codes.CONFLICT,
            message: "User credentials changed during account deletion",
          });
        }

        await tx.delete(spacesTable).where(eq(spacesTable.userId, id));
        await tx.delete(usersTable).where(eq(usersTable.id, id));
      }),
    );

    return {
      data: {
        success: true,
      },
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
