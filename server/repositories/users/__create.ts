import { isSQLiteError, logger } from "#imports";

import LOG_TYPES from "~~/server/constants/logs.js";

import db from "~~/server/db/index.js";
import { usersTable } from "~~/server/db/schemas/users.js";

import type { RepositoryResult } from "~~/server/types/repository.js";
import type { DbUser } from "~~/server/types/user.js";

import CustomError from "~~/shared/helpers/error/customError.js";

/**
 * Create user
 */
export default async function(
  toCreate: DbUser
): RepositoryResult<DbUser> {
  try {
    const user = await db
      .insert(usersTable)
      .values(toCreate)
      .returning()
      .then(r => r[0])

    if(!user) throw CustomError.create({ 
      code: CustomError.codes.FATAL, 
      message: "Unknown error when creating user" 
    })

    return { data: user }
  } catch (error) {
    if(CustomError.check(error)) return { error }

    if(isSQLiteError(error)) switch (error.cause.rawCode) {
      case 2067: {
        return { 
          error: { 
            message: `User with username "${toCreate.username}" already exist`,
            code: CustomError.codes.DUPLICATE
          }
        }
      }
      default: {
        logger(error.cause.code, { type: LOG_TYPES.SQLITE })
        return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
      }
    }
    
    logger(error)
    return { error: { message: "Fatal", code: CustomError.codes.FATAL } }
  }
}