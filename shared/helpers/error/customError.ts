const CUSTOM_ERROR_CODES = {
  CONFLICT: "conflict",
  DUPLICATE: "duplicate",
  EXPIRED: "expired",
  FATAL: "fatal",
  INVALID: "invalid",
  /**
   * The supplied key does not grant access to the requested data.
   */
  INVALID_KEY: "invalidKey",
  NOT_FOUND: "notFound",
  RETRY: "retry",
  STORAGE: "storage",
  WRONG_PASSWORD: "wrongPassword",
  TOO_LARGE: "tooLarge",
  UNSUPPORTED: "unsupported",
} as const;

export type CustomErrorType = {
  message: string;
  code: (typeof CUSTOM_ERROR_CODES)[keyof typeof CUSTOM_ERROR_CODES];
};

/**
 * Create and recognize domain errors shared by application layers.
 */
const CustomError = {
  /**
   * Check the shape and code of a domain error.
   *
   * @param error - Value received from a caller or caught during an operation
   * @return Whether the value matches the type, without verifying its origin
   */
  check(error: unknown): error is CustomErrorType {
    return (
      typeof error === "object" &&
      error !== null &&
      "message" in error &&
      typeof error.message === "string" &&
      "code" in error &&
      typeof error.code === "string" &&
      Object.values(CUSTOM_ERROR_CODES).some((c) => error.code === c)
    );
  },

  /**
   * Codes of possible errors
   */
  codes: CUSTOM_ERROR_CODES,

  /**
   * Type-check a domain error without wrapping it in an exception.
   *
   * @param error - Domain code and caller-provided message
   * @return The original error object
   */
  create(error: CustomErrorType) {
    return error;
  },
};
export default CustomError;
