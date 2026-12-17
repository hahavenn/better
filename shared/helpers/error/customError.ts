const CUSTOM_ERROR_CODES = {
  CONFLICT: "conflict",
  DUPLICATE: "duplicate",
  EXPIRED: "expired",
  FATAL: "fatal",
  INVALID: "invalid",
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
 * Custom error object to handler logic errors
 */
const CustomError = {
  /**
   * Check if provided error is `CustomErrorType`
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
   * Create and return typed error for further handling
   */
  create(error: CustomErrorType) {
    return error;
  },
};
export default CustomError;
