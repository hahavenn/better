const CUSTOM_ERROR_CODES = {
  FATAL: "fatal",
  NOT_FOUND: "notFound",
  DUPLICATE: "duplicate",
  INVALID: "invalid"
} as const

export type CustomErrorType = {
  message: string;
  code: (typeof CUSTOM_ERROR_CODES)[keyof typeof CUSTOM_ERROR_CODES];
}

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
      Object.values(CUSTOM_ERROR_CODES).some(c => error.code === c)
    )
  },

  /**
   * Create and return typed error for further handling
   */
  create(error: CustomErrorType) {
    return error
  }, 

  /**
   * Codes of possible errors
   */
  codes: CUSTOM_ERROR_CODES
}
export default CustomError