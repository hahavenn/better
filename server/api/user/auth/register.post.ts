import { v4 } from "uuid";

import db from "~~/server/db";
import { usersTable } from "~~/server/db/schema/users";

import LOG_TYPES from "~~/server/constants/logs";
import SQLITE_RESULT_CODES from "~~/server/constants/SQLiteResultCodes";

import type { AuthRegisterResponse } from "~~/shared/types/api_response/auth/register";

import { UserCredentialsZodSchema } from "~~/shared/zod/user";

defineRouteMeta({
  openAPI: {
    tags: ["Auth"],
    description:
      "Register user by user credentials and set access&refresh jwt's",
    summary: "Register user",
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
      201: {
        description: "User created, access&refresh jwt's was set",
        content: {
          "application/json": {
            example: {
              userId: "efdac001-68e7-4f92-9340-ea462e65c712",
              login: "hahavenn",
            },
          },
        },
      },
      409: {
        description: "User with given login already exist",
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
  async handler(event): Promise<AuthRegisterResponse> {
    const userCredentialsParse = UserCredentialsZodSchema.safeParse(
      await readBody(event)
    );
    if (!userCredentialsParse.success) {
      throw createError({
        status: 422,
        statusText: userCredentialsParse.error.issues[0]?.message ?? "Incorrect user credentials"
      })
    }

    const credentials = userCredentialsParse.data;
    const hashedPassword = await hashPassword(credentials.password);
    const userId = v4();

    try {
      await db.insert(usersTable).values({
        id: userId,
        login: credentials.login,
        password: hashedPassword,
        updatedAt: new Date().toUTCString(),
      });
    } catch (error) {
      if (isSQLiteError(error)) {
        switch (error.cause.code) {
          case SQLITE_RESULT_CODES[2067]: {
            throw createError({
              status: 409,
              statusText: `User with login '${credentials.login}' already exist`
            })
          }

          default: {
            logger(error.cause.code, {
              type: LOG_TYPES.SQLITE,
            });

            throw createError({
              status: 500,
              statusText: "Fatal"
            })
          }
        }
      }

      logger(error);
      throw createError({
        status: 500,
        statusText: "Fatal"
      })
    }

    const user = {
      id: userId,
      login: credentials.login,
    }
    await setUserSession(event, {
      user
    })

    setResponseStatus(event, 201);
    return {
      id: userId,
      login: credentials.login,
    };
  },
});
