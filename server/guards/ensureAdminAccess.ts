import { createError } from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";
import hasAdminAccess from "~~/shared/helpers/userGroups/hasAdminAccess.js";

import UserGroupsService from "~~/server/services/userGroups/index.js";

/**
 * Require current membership in a group permitting administration.
 *
 * @param userId - Account already authenticated by ensureAuth in this request
 * @return Completion when the authoritative membership grants access
 */
export default async function (userId: string) {
  const groups = await UserGroupsService.getByUserId(userId);
  if (groups.error) {
    throw createError({
      status: groups.error.code === CustomError.codes.RETRY ? 503 : 500,
      statusText: groups.error.message,
    });
  }
  if (!hasAdminAccess(groups.data)) {
    throw createError({
      status: 403,
      statusText: "Forbidden",
    });
  }
}
