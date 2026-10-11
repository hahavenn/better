import UserUpdateUsernameSchema from "~~/shared/schemas/users/updateUsername.js";

/**
 * Validate a username update request
 *
 * @param data - Request body to validate
 * @return Zod validation result
 */
export default function (data: unknown) {
  return UserUpdateUsernameSchema.safeParse(data);
}
