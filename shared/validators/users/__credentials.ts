import type {
  UserCredentialsValidationIssue,
  UserCredentialsValidationResult,
} from "~~/shared/types/users.js";

import UserCredentialsSchema from "~~/shared/schemas/users/credentials.js";

/**
 * Validate user credentials
 * @param credentials `username` and `password` to validate
 */
export default function (
  credentials: unknown,
): UserCredentialsValidationResult {
  const parsed = UserCredentialsSchema.safeParse(credentials);

  if (!parsed.success) {
    const issues: UserCredentialsValidationIssue[] = parsed.error.issues.map(
      (issue) => {
        const [field] = issue.path;

        return {
          code:
            issue.code === "invalid_format" ||
            issue.code === "invalid_type" ||
            issue.code === "too_big" ||
            issue.code === "too_small"
              ? issue.code
              : "unknown",
          field: field === "password" || field === "username" ? field : null,
          message: issue.message,
        };
      },
    );

    return {
      error: {
        issues,
        message: issues[0]?.message ?? "Incorrect user credentials",
      },
    };
  }

  return {
    data: parsed.data,
  };
}
