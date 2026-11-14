import { createError, type RequestEvent, setCookie } from "nuxt/server";
import { clearUserSession } from "#imports";

import { SESSION_ENDED_COOKIE } from "~~/shared/constants/users.js";

/**
 * Clear an invalid session, leave a short-lived client signal and throw 401
 *
 * @param event - Current request event
 */
export default async function (event: RequestEvent): Promise<never> {
  await clearUserSession(event);
  setCookie(event, SESSION_ENDED_COOKIE, "1", {
    httpOnly: false,
    maxAge: 60,
    path: "/",
    sameSite: "lax",
  });

  throw createError({
    status: 401,
    statusText: "Session ended",
  });
}
