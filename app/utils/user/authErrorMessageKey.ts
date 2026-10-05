export type AuthAction = "logIn" | "register";

/**
 * Resolve a localized message key for an auth request failure
 *
 * @param action - Auth operation that failed
 * @param code - Numeric HTTP status (`0` for a network failure)
 * @return Localized message key safe to show to the user
 */
export default function (action: AuthAction, code: number): string {
  if (action === "logIn" && (code === 401 || code === 404)) {
    return "auth.errors.invalid_credentials";
  }

  if (action === "register" && code === 409) {
    return "auth.errors.username_taken";
  }

  switch (code) {
    case 0:
      return "errors.network";
    case 422:
      return "auth.errors.invalid_data";
    case 500:
      return "errors.server";
    case 503:
      return "errors.unavailable";
    default:
      return "errors.unknown";
  }
}
