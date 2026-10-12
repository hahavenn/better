import { and, eq } from "drizzle-orm";
import { isSQLiteError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { Transaction } from "~~/server/types/transaction.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

type DeleteRelatedDataTransaction = (
  tx: Transaction,
  userId: DbUser["id"],
) => RepositoryResult<{
  success: true;
}>;

/**
 * Atomically delete a user and all data owned by that user
 *
 * @param id - User id to delete
 * @param sessionVersion - Version verified with the submitted credentials
 * @param relatedDataTransactions - Domain cleanup callbacks to run first
 * @return Successful deletion result or a repository error
 */
export default async function (
  id: DbUser["id"],
  sessionVersion: DbUser["sessionVersion"],
  relatedDataTransactions: DeleteRelatedDataTransaction[],
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        for (const runTransaction of relatedDataTransactions) {
          // biome-ignore lint/performance/noAwaitInLoops: cleanup handlers must run sequentially in one transaction
          const result = await runTransaction(tx, id);
          if (result.error) {
            throw result.error;
          }
        }

        const deleted = await tx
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
          .then((rows) => rows[0]);

        if (!deleted) {
          throw CustomError.create({
            code: CustomError.codes.CONFLICT,
            message: "User credentials changed during account deletion",
          });
        }
      }),
    );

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

    if (isSQLiteError(error)) {
      if (error.cause.code === "SQLITE_BUSY") {
        return {
          error: {
            code: CustomError.codes.RETRY,
            message: "Try again later",
          },
        };
      }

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

    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Fatal",
      },
    };
  }
}
