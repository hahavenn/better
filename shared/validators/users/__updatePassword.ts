import UserUpdatePasswordSchema from "~~/shared/schemas/users/updatePassword.js";

/**
 * Validate a password update request
 *
 * @param data - Request body to validate
 * @return Zod validation result
 */
export default function (data: unknown) {
  return UserUpdatePasswordSchema.safeParse(data);
}
