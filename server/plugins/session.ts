import { isNuxtError } from "nuxt/server";
import { defineNitroPlugin, sessionHooks } from "#imports";

import getAuthenticatedUser from "~~/server/utils/session/getAuthenticatedUser.js";

import ensureValidUserSession from "~~/server/guards/ensureValidUserSession.js";

/**
 * Validate authenticated sessions whenever they are fetched by auth-utils
 *
 * @description
 * Compares the private session version with the current user
 * record so credential changes invalidate older sessions. Refreshes public
 * memberships from the database without rewriting the cookie. An invalid session
 * is stripped of authenticated data and marked as ended for client cleanup.
 */
export default defineNitroPlugin(() => {
  sessionHooks.hook("fetch", async (session, event) => {
    if (!session.user) {
      return;
    }

    try {
      await ensureValidUserSession(event, session);
      session.user = await getAuthenticatedUser(session.user);
    } catch (error) {
      if (isNuxtError(error) && error.status === 401) {
        Reflect.deleteProperty(session, "secure");
        Reflect.deleteProperty(session, "user");
        session.ended = true;
        return;
      }

      throw error;
    }
  });
});
