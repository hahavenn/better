import { type H3Event, replaceUserSession } from "#imports";

import type { DbUser } from "~~/server/types/user.js";

import UsersService from "~~/server/services/users/index.js";

/**
 * Replace the current cookie with an authenticated user session
 *
 * @param event - Current request event
 * @param user - User identity and current session version
 * @return Newly stored session
 */
export default async function (
  event: H3Event,
  user: Pick<DbUser, "id" | "sessionVersion" | "username">,
) {
  return await replaceUserSession(event, {
    secure: {
      sessionVersion: user.sessionVersion,
    },
    user: UsersService.buildAuthenticatedUserEntity(user),
  });
}
