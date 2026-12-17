import { sql } from "drizzle-orm";

import type { RepositoryResult } from "~~/server/types/repository.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import withDbRetry from "~~/server/utils/db/withDbRetry.js";
import storageError from "~~/server/utils/errors/storageError.js";
import logger from "~~/server/utils/logger/logger.js";
import isPostgreSQLError from "~~/server/utils/typeGuards/isPostgreSQLError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { userProfilesTable } from "~~/server/db/schemas/userProfiles.js";

import db from "~~/server/db/index.js";

/**
 * Find current avatar versions for private byte reconciliation.
 *
 * @param ids - Candidate publication versions.
 * @return Live versions or a mapped database error.
 */
export default async function (ids: string[]): RepositoryResult<string[]> {
  try {
    if (ids.length === 0) {
      return {
        data: [],
      };
    }
    const rows = await withDbRetry(() =>
      db
        .select({
          avatar: userProfilesTable.avatar,
        })
        .from(userProfilesTable)
        .where(
          sql`${userProfilesTable.avatar}->>'id' in (${sql.join(
            ids.map((id) => sql`${id}`),
            sql`, `,
          )})`,
        ),
    );
    return {
      data: rows.flatMap((row) =>
        row.avatar
          ? [
              row.avatar.id,
            ]
          : [],
      ),
    };
  } catch (error) {
    const capacityError = storageError(error);
    if (capacityError) {
      return {
        error: capacityError,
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
      logger("Profile persistence failed", {
        type: LOG_TYPES.DATABASE,
      });
    }
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Unable to access profile",
      },
    };
  }
}
