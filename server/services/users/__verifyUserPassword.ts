import { verifyPassword } from "#imports";

import type { DbUser } from "~~/server/types/user.js";

import CustomError, {
  type CustomErrorType,
} from "~~/shared/helpers/error/customError.js";

/**
 * Verify user's password with stored hashed one
 *
 * @param hashedPassword hashed password from database
 * @param password password to verify
 *
 * @returns status of verification
 */
export default async function (
  hashedPassword: DbUser["password"],
  password: string,
): Promise<
  | {
      success: true;
      error?: never;
    }
  | {
      success?: never;
      error: CustomErrorType;
    }
> {
  const success = await verifyPassword(hashedPassword, password);

  if (!success) {
    return {
      error: CustomError.create({
        code: CustomError.codes.INVALID,
        message: "Invalid password",
      }),
    };
  }

  return {
    success: true,
  };
}
