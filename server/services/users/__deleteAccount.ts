import type { DbUser } from "~~/server/types/user.js";
import type { UserCredentials } from "~~/shared/types/users.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import UsersRepository from "~~/server/repositories/users/index.js";

import __deleteDataTransactionRunners from "./__deleteDataTransactionRunners.js";
import verifyCurrentPassword from "./__verifyCurrentPassword.js";

/**
 * Verify current credentials and delete the account with all owned data
 *
 * @param id - Authenticated user id
 * @param credentials - Manually submitted current username and password
 * @return Successful deletion result or an authorization/repository error
 */
export default async function (id: DbUser["id"], credentials: UserCredentials) {
  const verificationResult = await verifyCurrentPassword(
    id,
    credentials.password,
  );
  if (verificationResult.error) {
    if (verificationResult.error.code === CustomError.codes.INVALID) {
      return {
        error: CustomError.create({
          code: CustomError.codes.INVALID,
          message: "Invalid username or password",
        }),
      };
    }

    return verificationResult;
  }

  const user = verificationResult.data;
  if (user.username !== credentials.username) {
    return {
      error: CustomError.create({
        code: CustomError.codes.INVALID,
        message: "Invalid username or password",
      }),
    };
  }

  return await UsersRepository.deleteAccount(
    id,
    user.sessionVersion,
    __deleteDataTransactionRunners,
  );
}
