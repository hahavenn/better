import { createError } from "#imports";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UsersService from "~~/server/services/users/index.js";

/**
 * Require fresh proof of the administrator password for a destructive request.
 *
 * @param userId - Authenticated administrator
 * @param password - Current password supplied with this mutation
 * @return Completion once the supplied password has been verified
 * @throws HTTP 403 on mismatch or a mapped verification failure
 */
export default async function (userId: string, password: string) {
  const result = await UsersService.verifyCurrentPassword(userId, password);
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error, {
        [CustomError.codes.INVALID]: 403,
      }),
      statusMessage: "Password verification failed",
    });
  }
}
