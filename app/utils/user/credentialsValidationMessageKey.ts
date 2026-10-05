import type { UserCredentialsValidationIssue } from "~~/shared/types/users.js";

const MESSAGE_KEYS = {
  password: {
    invalid_type: "auth.validation.password.required",
    too_big: "auth.validation.password.too_long",
    too_small: "auth.validation.password.required",
  },
  username: {
    invalid_format: "auth.validation.username.invalid_characters",
    invalid_type: "auth.validation.username.required",
    too_big: "auth.validation.username.too_long",
    too_small: "auth.validation.username.required",
  },
} as const;

/**
 * Resolve a localized message key for a credentials validation issue
 *
 * @param issue - Structured issue returned by the shared credentials validator
 * @return Localized message key, or the general invalid-data key for an unknown issue
 */
export default function (issue: UserCredentialsValidationIssue): string {
  if (issue.field === "password") {
    return (
      MESSAGE_KEYS.password[issue.code as keyof typeof MESSAGE_KEYS.password] ??
      "auth.errors.invalid_data"
    );
  }

  if (issue.field === "username") {
    return (
      MESSAGE_KEYS.username[issue.code as keyof typeof MESSAGE_KEYS.username] ??
      "auth.errors.invalid_data"
    );
  }

  return "auth.errors.invalid_data";
}
