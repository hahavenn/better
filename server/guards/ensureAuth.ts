import { createError, getUserSession, type H3Event } from "#imports";

/**
 * Ensure user authenticated. If so - return userId, otherwise throw 401 error
 */
export default async function (event: H3Event) {
  const session = await getUserSession(event);
  if (!session.user) {
    throw createError({
      status: 401,
      statusText: "Unauthorized",
    });
  }
  return session.user.id;
}
