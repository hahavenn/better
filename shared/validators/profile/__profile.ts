import UserProfileSchema from "~~/shared/schemas/users/profile/profile.js";

/**
 * Validate and normalize a complete profile update.
 *
 * @param data - Untrusted request body
 * @return Parsed profile or structured validation issues
 */
export default function (data: unknown) {
  return UserProfileSchema.safeParse(data);
}
