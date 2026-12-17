import { and, eq } from "drizzle-orm";
import { isPostgreSQLError, logger, withDbRetry } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { RunCurrentPasswordVerification } from "~~/server/types/spaces/currentPasswordVerification.js";
import type { DbSpace } from "~~/server/types/spaces/index.js";
import type { DbUser } from "~~/server/types/user.js";

import LOG_TYPES from "~~/server/constants/logs.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { spaceBaseSettingsTable } from "~~/server/db/schemas/spaceBaseSettings.js";
import { spacesTable } from "~~/server/db/schemas/spaces.js";
import { usersTable } from "~~/server/db/schemas/users.js";

import db from "~~/server/db/index.js";

/**
 * Atomically update deletion protection and the parent space timestamp.
 *
 * @description The settings row is locked so protection changes serialize
 * with deletion. Disabling protection requires a service-supplied password
 * verification callback, and the final update checks the verified session
 * version to reject a concurrent credentials change.
 *
 * @param spaceId - Space whose protection is updated
 * @param userId - Authenticated owner of the space
 * @param enabled - Next deletion-protection state
 * @param updatedAt - Timestamp shared by the mutation
 * @param runCurrentPasswordVerification - Required when disabling protection
 */
export default async function (
  spaceId: DbSpace["id"],
  userId: DbUser["id"],
  enabled: boolean,
  updatedAt: DbSpace["updatedAt"],
  runCurrentPasswordVerification?: RunCurrentPasswordVerification,
): RepositoryResult<{
  success: true;
}> {
  try {
    await withDbRetry(() =>
      db.transaction(async (tx) => {
        const settings = await tx
          .select({
            spaceId: spaceBaseSettingsTable.spaceId,
          })
          .from(spaceBaseSettingsTable)
          .where(eq(spaceBaseSettingsTable.spaceId, spaceId))
          .for("update")
          .then((rows) => rows[0]);

        if (!settings) {
          throw CustomError.create({
            code: CustomError.codes.NOT_FOUND,
            message: "Space not found",
          });
        }

        let verifiedSessionVersion: DbUser["sessionVersion"] | undefined;
        if (!enabled) {
          if (!runCurrentPasswordVerification) {
            throw CustomError.create({
              code: CustomError.codes.INVALID,
              message: "Current password is required",
            });
          }

          const verificationResult = await runCurrentPasswordVerification();
          if (verificationResult.error) {
            throw verificationResult.error;
          }
          verifiedSessionVersion = verificationResult.data.sessionVersion;

          const currentUser = await tx
            .select({
              sessionVersion: usersTable.sessionVersion,
            })
            .from(usersTable)
            .where(eq(usersTable.id, userId))
            .for("update")
            .then((rows) => rows[0]);
          if (currentUser?.sessionVersion !== verifiedSessionVersion) {
            throw CustomError.create({
              code: CustomError.codes.CONFLICT,
              message: "User credentials changed during protection update",
            });
          }
        }

        const updatedSpace = await tx
          .update(spacesTable)
          .set({
            updatedAt,
          })
          .where(
            and(eq(spacesTable.id, spaceId), eq(spacesTable.userId, userId)),
          )
          .returning({
            id: spacesTable.id,
          })
          .then((rows) => rows[0]);

        if (!updatedSpace) {
          throw CustomError.create({
            code:
              verifiedSessionVersion === undefined
                ? CustomError.codes.NOT_FOUND
                : CustomError.codes.CONFLICT,
            message:
              verifiedSessionVersion === undefined
                ? "Space not found"
                : "User credentials changed during protection update",
          });
        }

        await tx
          .update(spaceBaseSettingsTable)
          .set({
            deleteRequiresPassword: enabled,
          })
          .where(eq(spaceBaseSettingsTable.spaceId, spaceId));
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
