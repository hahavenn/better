import { getUserSession, type H3Event } from "#imports";

import ensureValidUserSession from "./ensureValidUserSession.js";

/**
 * Ensure user authenticated. If so - return userId, otherwise throw 401 error
 */
export default async function (event: H3Event) {
  const session = await getUserSession(event);
  return await ensureValidUserSession(event, session);
}
