import { createError, type RequestEvent } from "nuxt/server";

import type { UserSession } from "#auth-utils";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import invalidateUserSession from "~~/server/utils/session/invalidateUserSession.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UsersService from "~~/server/services/users/index.js";

/**
 * Validate the authenticated user and private session version against the DB
 *
 * @param event - Current request event
 * @param session - Decrypted cookie session
 * @return Authenticated user id
 */
export default async function (event: RequestEvent, session: UserSession) {
  const user = session.user;
  const sessionVersion = session.secure?.sessionVersion;
  if (!user || sessionVersion === undefined) {
    if (user) {
      await invalidateUserSession(event);
    }

    throw createError({
      status: 401,
      statusText: "Unauthorized",
    });
  }

  const userResult = await UsersService.getSessionFields(user.id);
  if (userResult.error) {
    if (
      userResult.error.code === CustomError.codes.RETRY ||
      userResult.error.code === CustomError.codes.STORAGE
    ) {
      throw createError({
        status: serviceErrorStatus(userResult.error),
        statusText: userResult.error.message,
      });
    }

    if (userResult.error.code === CustomError.codes.NOT_FOUND) {
      await invalidateUserSession(event);
    }

    throw createError({
      status: 500,
      statusText: userResult.error.message,
    });
  }

  if (userResult.data.sessionVersion !== sessionVersion) {
    await invalidateUserSession(event);
  }

  return user.id;
}
