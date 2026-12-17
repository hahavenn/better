import { createError } from "#imports";

import type { DbUser } from "~~/server/types/user.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import UserGroupsService from "~~/server/services/userGroups/index.js";
import UsersService from "~~/server/services/users/index.js";

/**
 * Build a public user with memberships read from the authoritative database.
 *
 * @param user - Previously authenticated account identity
 * @return Public user, without exposing private authentication fields
 */
export default async function (user: Pick<DbUser, "id" | "username">) {
  const groups = await UserGroupsService.getByUserId(user.id);
  if (groups.error) {
    throw createError({
      status: groups.error.code === CustomError.codes.RETRY ? 503 : 500,
      statusText: groups.error.message,
    });
  }
  return UsersService.buildAuthenticatedUserEntity(user, groups.data);
}
