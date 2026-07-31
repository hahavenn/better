import { hashPassword } from "#imports"
import { v4 } from "uuid"

import UsersRepository from "~~/server/repositories/users/index.js"

import type { DbUser } from "~~/server/types/user.js"

/**
 * Create user entity, that ready to be inserted to DB
 * 
 * @param data - data that required to create a new user
 */
export default async function(data: Pick<DbUser, "username" | "password">) {
  const createdAt = new Date().toISOString()

  const toCreate = {
    id: v4(),
    username: data.username,
    updatedAt: createdAt,
    createdAt: createdAt,
    password: await hashPassword(data.password)
  }

  return await UsersRepository.create(toCreate)
}