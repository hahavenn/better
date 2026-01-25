import { eq } from "drizzle-orm"
import db from "~~/server/db"
import { usersTable } from "~~/server/db/schema/users"

import LOG_TYPES from "~~/server/constants/logs"

import type { UserMeResponse } from "~~/shared/types/api_response/user/me"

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
      },
      404: {
        description: "User not found",
      },
      500: {
        description: "Server error. See logs",
      }
    }
  }
})

export default defineEventHandler({
  async handler(event): Promise<UserMeResponse> {
    const session = await getUserSession(event);
    console.log("session", session.user)
    const userId = session.user?.id;
    if(!userId) {
      throw createError({
        status: 401,
        statusText: "Unauthorized"
      })
    }

    let user: {
      id: typeof usersTable.$inferSelect["id"],
      login: typeof usersTable.$inferSelect["login"],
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
      throw createError({
        status: 500,
        statusText: "Fatal"
      })
    }
    if(!user) {
      throw createError({
        status: 404,
        statusText: "User not found"
      })
    }

    return {
      ...user
    }
  }
})