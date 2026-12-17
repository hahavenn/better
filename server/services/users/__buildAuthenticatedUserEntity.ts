import type { User } from "#auth-utils";
import type { DbUser } from "~~/server/types/user.js";
import type { UserGroupIds } from "~~/shared/types/userGroups.js";

/**
 * Project authenticated identity and authoritative groups into public data.
 *
 * @param user - Account identity without requiring private credentials
 * @param groups - Current memberships read by the server
 * @return Stable public user representation
 */
export default function (
  user: Pick<DbUser, "id" | "username">,
  groups: UserGroupIds,
): User {
  return {
    id: user.id,

    username: user.username,

    groups,
  };
}
