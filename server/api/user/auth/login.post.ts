import { eq } from "drizzle-orm";
import db from "~~/server/db";
import { usersTable } from "~~/server/db/schema/users";

import { UserCredentialsZodSchema } from "~~/shared/zod/user";
import type { AuthLoginResponse } from "~~/shared/types/api_response/auth/login";

import LOG_TYPES from "~~/server/constants/logs";

defineRouteMeta({
  openAPI: {
    tags: ["Auth"],
    description: "Log in user by user credentials and set access&refresh jwt's",
    summary: "Login user",
    requestBody: {
      content: {
        "application/json": {
          example: {
            login: "hahavenn",
            password: "hahavenn",
          },
        },
      },
    },
    responses: {
      200: {
        description: "User authorized, access&refresh jwt's was set",
        content: {
          "application/json": {
            example: {
              userId: "efdac001-68e7-4f92-9340-ea462e65c712",
              login: "hahavenn",
            },
          },
        },
      },
      401: {
        description: "Authorization failed. Invalid login or password or non-exist user",
      },
      422: {
        description: "Invalid user credentials",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<AuthLoginResponse> {
    const userCredentialsParse = UserCredentialsZodSchema.safeParse(
      await readBody(event)
    );
    if (!userCredentialsParse.success) {
      throw createError({
        status: 422,
        statusText: userCredentialsParse.error.issues[0]?.message ?? "Incorrect user credentials"
      })
    }
    const userCredentials = userCredentialsParse.data;

    let user: {
      id: typeof usersTable.$inferSelect["id"],
      login: typeof usersTable.$inferSelect["login"],
      password: typeof usersTable.$inferSelect["password"],
    } | undefined;
    try {
      user = (
        await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.login, userCredentials.login))
      )[0];
    } catch (error) {
      switch (true) {
        case (isSQLiteError(error)): {
          logger(error, { type: LOG_TYPES.SQLITE })
          break
        }
        default: {
          logger(error)
        }
      }
      throw createError({
        status: 500,
        statusText: "Fatal"
      })
    }

    if (user === undefined) {
      throw createError({
        status: 401,
        statusText: "Invalid login or password"
      })
    }

    const isPasswordCorrect = await verifyPassword(user.password, userCredentials.password);
    if (!isPasswordCorrect) {
      throw createError({
        status: 401,
        statusText: "Invalid login or password"
      })
    }

    const authenticatedUser = {
      id: user.id,
      login: user.login,
    }
    await setUserSession(event, {
      user: authenticatedUser
    })

    return authenticatedUser;
  },
});
