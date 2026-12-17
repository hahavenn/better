import { type H3Event, replaceUserSession } from "#imports";

import type { DbUser } from "~~/server/types/user.js";

import getAuthenticatedUser from "./getAuthenticatedUser.js";

/**
 * Replace the current cookie with an authenticated account and current groups.
 *
 * @param event - Current request event
 * @param user - Verified identity and current private session version
 * @return Public user stored in the new session
 */
export default async function (
  event: H3Event,
  user: Pick<DbUser, "id" | "sessionVersion" | "username">,
) {
  const authenticatedUser = await getAuthenticatedUser(user);
  await replaceUserSession(event, {
    secure: {
      sessionVersion: user.sessionVersion,
    },
    user: authenticatedUser,
  });
  return authenticatedUser;
}
