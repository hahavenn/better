import type { DbUser } from "~~/server/types/user.js";
import type { UserUsernameUpdate } from "~~/shared/types/users.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import UsersRepository from "~~/server/repositories/users/index.js";

import verifyCurrentPassword from "./__verifyCurrentPassword.js";

/**
 * Verify the current password and update the username
 *
 * @param id - Authenticated user id
 * @param data - New username and current password
 * @return Updated user with an incremented session version
 */
export default async function (id: DbUser["id"], data: UserUsernameUpdate) {
  const verificationResult = await verifyCurrentPassword(id, data.password);
  if (verificationResult.error) {
    return verificationResult;
  }

  const user = verificationResult.data;
  if (user.username === data.username) {
    return {
      error: CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "New username must differ from the current username",
      }),
    };
  }

  return await UsersRepository.updateCredentials(id, user.sessionVersion, {
    updatedAt: new Date().toISOString(),
    username: data.username,
  });
}
