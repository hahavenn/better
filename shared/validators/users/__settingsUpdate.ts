import UserSettingsUpdateSchema from "~~/shared/schemas/users/settingsUpdate.js";

/**
 * Validate a user settings update request
 *
 * @param data - Request body to validate
 * @return Zod validation result
 */
export default function (data: unknown) {
  return UserSettingsUpdateSchema.safeParse(data);
}
