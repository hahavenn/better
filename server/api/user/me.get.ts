import { eq } from "drizzle-orm"
import db from "~~/server/db"
import { usersTable } from "~~/server/db/schema/users"
import type { UserSelectType } from "~~/server/db/types/users"

import LOG_TYPES from "~~/server/constants/logs"

import type { UserMeResponse } from "~~/shared/types/api_response/user/me"
import type { ErrorResponse } from "~~/shared/types/api_response/error"

defineRouteMeta({
  openAPI: {
    tags: ["User"],
    description: "Send full info about user himself",
    summary: "Full info about user himself",
    responses: {
      200: {
        description: "Access token valid, send full info about user with userId from access token",
        content: {
          "application/json": {
            example: {
              userId: "efdac001-68e7-4f92-9340-ea462e65c712",
              login: "hahavenn",
            }
          }
        }
      },
      401: {
        description: "Unauthorized. No access token or invalid access token",
        content: {
          "application/json": {
            example: {
              message: "Unauthorized",
            }
          }
        }
      },
      404: {
        description: "User not found",
        content: {
          "application/json": {
            example: {
              message: "User not found",
            }
          }
        }
      },
      500: {
        description: "Server error. See logs",
        content: {
          "application/json": {
            example: {
              message: "Fatal",
            }
          }
        }
      }
    }
  }
})

export default defineEventHandler({
  async handler(event): Promise<UserMeResponse | ErrorResponse> {
    const userId = getUserId(event);
    if(!userId) {
      setResponseStatus(event, 401)
      return { message: "Unauthorized" }
    }

    let user: {
      id: UserSelectType["id"],
      login: UserSelectType["login"],
    } | undefined

    try {
      user = (
        await db
          .select({
            id: usersTable.id,
            login: usersTable.login
          })
          .from(usersTable)
          .where(
            eq(usersTable.id, userId)
          )
        )[0]
    } catch (error) {
      logger(error, {
        type: isSQLiteError(error) ? LOG_TYPES.SQLITE : undefined,
      });
      setResponseStatus(event, 500);
      return { message: "Fatal" };
    }
    if(!user) {
      setResponseStatus(event, 404)
      return { message: "User not found" }
    }

    return {
      ...user
    }
  }
})