import { eq } from "drizzle-orm";

import LOG_TYPES from "~~/server/constants/logs.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import db from "~~/server/db/index.js";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import { usersTable } from "~~/server/db/schemas/users.js";
import { isSQLiteError, logger } from "#imports";

/**
 * Get user data by provided `username`
 */
export default async function(
  username: DbUser['username']
): RepositoryResult<DbUser>
export default async function(
  username: DbUser['username'],
  toReturn: [keyof DbUser, ...(keyof DbUser)[]]
): RepositoryResult<Partial<DbUser>>
export default async function(
  username: DbUser['username'],
  toReturn?: [keyof DbUser, ...(keyof DbUser)[]]
): RepositoryResult<DbUser | Partial<DbUser>> {
  try {
    const toReturnFields = toReturn 
      ? Object.fromEntries(
        toReturn.map(f => ([f, usersTable[f]]))
      )
      : undefined

    const user = await (toReturnFields ? db.select(toReturnFields) : db.select())
      .from(usersTable)
      .where(eq(usersTable.username, username))
      .then(r => r[0])

    if(!user) throw CustomError.create({ 
      code: CustomError.codes.NOT_FOUND, 
      message: `User with provided username '${username}' doesn't exist` 
    })
    
    if(toReturn) return { data: user as DbUser }

    return { data: user as Partial<DbUser> }
  } catch (error) {
    if(CustomError.check(error)) return { error }

    if(isSQLiteError(error)) switch(error.cause.rawCode) {
      default: {
        logger(error.cause.code, { type: LOG_TYPES.SQLITE })
        return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
      }
    }

    logger(error)
    return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
  }
}