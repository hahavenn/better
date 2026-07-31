import UsersRepository from "~~/server/repositories/users/index.js";

import type { DbUser } from "~~/server/types/user.js";

/**
 * Get user auth fields by provided `username`
 */
export default async function(username: DbUser["username"]) {
  return await UsersRepository.getByUsername(username, ['id', 'username', 'password'])
}