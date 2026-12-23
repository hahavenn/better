import { PASSWORD_ERRORS } from "~~/server/constants/passwords.js";
import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import storageError from "~~/server/utils/errors/storageError.js";
import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Return only public details after a failed lookup or transaction rollback.
 *
 * @description
 * CustomError checks the object shape. Match the known code and message
 * together to avoid returning an arbitrary exception's message or cause.
 * @param cause - Failure caught outside the database operation
 * @return Safe repository error and remaining capacity when applicable
 */
export default function (cause: unknown) {
  if (CustomError.check(cause)) {
    const error = Object.values(PASSWORD_ERRORS).find(
      (item) => item.code === cause.code && item.message === cause.message,
    );

    if (error) {
      const available =
        error === PASSWORD_ERRORS.VAULT_FULL &&
        "available" in cause &&
        typeof cause.available === "number" &&
        Number.isInteger(cause.available) &&
        cause.available >= 0 &&
        cause.available <= MAX_PASSWORD_ENTRIES
          ? cause.available
          : null;

      return {
        error,
        available,
      };
    }
  }

  if (storageError(cause)) {
    return {
      error: CustomError.create({
        code: CustomError.codes.STORAGE,
        message: "Storage full",
      }),
      available: null,
    };
  }

  const databaseError = cause instanceof Error ? cause.cause : null;

  if (
    databaseError &&
    typeof databaseError === "object" &&
    "code" in databaseError &&
    (databaseError.code === "40001" || databaseError.code === "40P01")
  ) {
    return {
      error: CustomError.create({
        code: CustomError.codes.RETRY,
        message: "Retry transaction",
      }),
      available: null,
    };
  }

  return {
    error: CustomError.create({
      code: CustomError.codes.FATAL,
      message: "Vault unavailable",
    }),
    available: null,
  };
}
