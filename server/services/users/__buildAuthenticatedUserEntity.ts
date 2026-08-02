import type { User } from "#auth-utils";

/**
 * Build authenticated user instance for further usage
 *
 * @description
 * This function defines shape of authenticated user instance without
 * miss-exposed properties of user from database
 *
 * @param user to be used as reference
 * @returns authenticated user instance
 */
export default function (user: User) {
  return {
    id: user.id,
    username: user.username,
  };
}
