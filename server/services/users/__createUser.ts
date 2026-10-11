import { v4 } from "uuid";
import { hashPassword } from "#imports";

import type { DbUser } from "~~/server/types/user.js";

import UsersRepository from "~~/server/repositories/users/index.js";

/**
 * Create user entity, that ready to be inserted to DB
 *
 * @param data - data that required to create a new user
 */
export default async function (data: Pick<DbUser, "username" | "password">) {
  const createdAt = new Date().toISOString();

  const toCreate = {
    createdAt,
    id: v4(),
    password: await hashPassword(data.password),
    sessionVersion: 1,
    updatedAt: createdAt,
    username: data.username,
  };

  return await UsersRepository.create(toCreate);
}
