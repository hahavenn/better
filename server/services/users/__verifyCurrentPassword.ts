import type { DbUser } from "~~/server/types/user.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import UsersRepository from "~~/server/repositories/users/index.js";

import verifyUserPassword from "./__verifyUserPassword.js";

/**
 * Load a user and verify the submitted current password
 *
 * @param id - Authenticated user id
 * @param password - Submitted current password
 * @return User auth fields when the password is valid
 */
export default async function (
  id: DbUser["id"],
  password: string,
): Promise<
  | {
      data: Pick<DbUser, "id" | "password" | "sessionVersion" | "username">;
      error?: never;
    }
  | {
      data?: never;
      error: ReturnType<typeof CustomError.create>;
    }
> {
  const userResult = await UsersRepository.getById(id, [
    "id",
    "password",
    "sessionVersion",
    "username",
  ]);
  if (userResult.error) {
    return userResult;
  }

  const user = userResult.data;
  if (
    user.id === undefined ||
    user.password === undefined ||
    user.sessionVersion === undefined ||
    user.username === undefined
  ) {
    return {
      error: CustomError.create({
        code: CustomError.codes.FATAL,
        message: "Required user fields were not selected",
      }),
    };
  }

  const verificationResult = await verifyUserPassword(user.password, password);
  if (verificationResult.error) {
    return verificationResult;
  }

  return {
    data: user as Pick<
      DbUser,
      "id" | "password" | "sessionVersion" | "username"
    >,
  };
}
