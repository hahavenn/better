import { hashPassword } from "#imports";

import type { DbUser } from "~~/server/types/user.js";
import type { UserPasswordUpdate } from "~~/shared/types/users.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import UsersRepository from "~~/server/repositories/users/index.js";

import verifyCurrentPassword from "./__verifyCurrentPassword.js";
import verifyUserPassword from "./__verifyUserPassword.js";

/**
 * Verify and replace a user's password
 *
 * @param id - Authenticated user id
 * @param data - Current and new passwords
 * @return Updated user with an incremented session version
 */
export default async function (id: DbUser["id"], data: UserPasswordUpdate) {
  const verificationResult = await verifyCurrentPassword(
    id,
    data.currentPassword,
  );
  if (verificationResult.error) {
    return verificationResult;
  }

  const user = verificationResult.data;
  const samePasswordResult = await verifyUserPassword(
    user.password,
    data.password,
  );
  if (samePasswordResult.success) {
    return {
      error: CustomError.create({
        code: CustomError.codes.CONFLICT,
        message: "New password must differ from the current password",
      }),
    };
  }

  return await UsersRepository.updateCredentials(id, user.sessionVersion, {
    password: await hashPassword(data.password),
    updatedAt: new Date().toISOString(),
  });
}
