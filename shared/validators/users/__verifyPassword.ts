import UserVerifyPasswordSchema from "~~/shared/schemas/users/verifyPassword.js";

/**
 * Validate a current-password verification request
 *
 * @param data - Request body to validate
 * @return Zod validation result
 */
export default function (data: unknown) {
  return UserVerifyPasswordSchema.safeParse(data);
}
