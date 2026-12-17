import type { RepositoryResult } from "~~/server/types/repository.js";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import UsersRepository from "~~/server/repositories/users/index.js";

import UserGroupsService from "~~/server/services/userGroups/index.js";

/**
 * Grant the system administrator group to an existing account.
 *
 * @param userId - Validated UUID selected by startup configuration or development tooling
 * @return False for a missing account, true after membership is ensured
 */
export default async function (userId: string): RepositoryResult<boolean> {
  const user = await UsersRepository.getById(userId, [
    "id",
  ]);
  if (user.error) {
    if (user.error.code === CustomError.codes.NOT_FOUND) {
      return {
        data: false,
      };
    }
    return user;
  }
  const membership = await UserGroupsService.add(userId, USER_GROUP_IDS.ADMIN);
  if (membership.error) {
    return membership;
  }
  return {
    data: true,
  };
}
