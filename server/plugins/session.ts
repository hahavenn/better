import { defineNitroPlugin, sessionHooks } from "#imports";

import ensureValidUserSession from "~~/server/guards/ensureValidUserSession.js";

/**
 * Validate authenticated sessions whenever they are fetched by auth-utils
 *
 * @description Compares the private session version with the current user
 * record so credential changes invalidate older sessions. An invalid session
 * is stripped of authenticated data and marked as ended for client cleanup.
 */
export default defineNitroPlugin(() => {
  sessionHooks.hook("fetch", async (session, event) => {
    if (!session.user) {
      return;
    }

    try {
      await ensureValidUserSession(event, session);
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "statusCode" in error &&
        error.statusCode === 401
      ) {
        Reflect.deleteProperty(session, "secure");
        Reflect.deleteProperty(session, "user");
        session.ended = true;
        return;
      }

      throw error;
    }
  });
});
