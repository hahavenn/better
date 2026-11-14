import { defineEventHandler, type RequestEvent } from "nuxt/server";
import { getUserSession, type H3Event } from "#imports";

import ensureValidUserSession from "./ensureValidUserSession.js";

/**
 * Adapt the legacy endpoint event through Nuxt's runtime handler bridge
 *
 * @description
 * Nuxt's handler accepts H3 events at runtime and supplies a RequestEvent to
 * its callback. Its public type only describes portable callers, so the
 * legacy input signature is asserted at this boundary alone.
 */
const __toRequestEvent = defineEventHandler((event) => event) as unknown as (
  event: H3Event,
) => RequestEvent;

/**
 * Ensure user authenticated. If so - return userId, otherwise throw 401 error
 *
 * @param event - Legacy endpoint event adapted before session operations
 * @return Authenticated user id
 */
export default async function (event: H3Event) {
  const requestEvent = __toRequestEvent(event);
  const session = await getUserSession(requestEvent);
  return await ensureValidUserSession(requestEvent, session);
}
