import type { DbUser } from "~~/server/types/user.js";
import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

/**
 * Password verification callback supplied by a service to a repository.
 *
 * @description The repository invokes it only while a protected mutation is
 * locked. The returned session version lets the final database statement
 * reject a concurrent credentials change without exposing the password to the
 * repository layer.
 */
export type RunCurrentPasswordVerification = () => Promise<
  | {
      data: Pick<DbUser, "sessionVersion">;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
>;
