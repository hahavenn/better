import type { DbUser } from "~~/server/types/user.js";

import UsersRepository from "~~/server/repositories/users/index.js";

/**
 * Get fields required to validate and refresh a user session
 *
 * @param id - User id stored in the session
 * @return Repository result with public identity and session version
 */
export default async function (id: DbUser["id"]) {
  return await UsersRepository.getById(id, [
    "id",
    "username",
    "sessionVersion",
  ]);
}
