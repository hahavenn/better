import { v4 } from "uuid";
import { hashPassword } from "#imports";

import type { Transaction } from "~~/server/types/transaction.js";
import type { DbUser } from "~~/server/types/user.js";

import { DEFAULT_USER_SETTINGS } from "~~/shared/constants/users.js";

import UserSettingsRepository from "~~/server/repositories/userSettings/index.js";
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

  return await UsersRepository.create(toCreate, (tx: Transaction) =>
    UserSettingsRepository.runCreateTransaction(tx, {
      ...DEFAULT_USER_SETTINGS,
      userId: toCreate.id,
    }),
  );
}
