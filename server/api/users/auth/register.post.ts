import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register.js";

import setAuthenticatedUserSession from "~~/server/utils/session/setAuthenticatedUserSession.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import UsersService from "~~/server/services/users/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Register a user from submitted credentials and start an authenticated user session",
    requestBody: {
      content: {
        "application/json": {
          example: {
            password: "hahavenn",
            username: "hahavenn",
          },
        },
      },
      required: true,
    },
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      201: {
        content: {
          "application/json": {
            example: {
              id: "efdac001-68e7-4f92-9340-ea462e65c712",
              username: "hahavenn",
              groups: [],
            },
          },
        },
        description: "User created and authenticated session started",
      },
      409: {
        description: "User with given username already exist",
      },
      422: {
        description: "Invalid user credentials",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Database is busy, try again later",
      },
    },
    summary: "Register user",
    tags: [
      "Auth",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersAuthRegisterResponse> {
    const userCredentialsValidateResult = UsersValidator.credentials(
      await readBody(event),
    );
    if (!userCredentialsValidateResult.data) {
      throw createError({
        status: 422,
        statusText: userCredentialsValidateResult.error.message,
      });
    }

    const userCredentials = userCredentialsValidateResult.data;

    const createUserResult = await UsersService.createUser(userCredentials);
    if (createUserResult.error) {
      switch (createUserResult.error.code) {
        case CustomError.codes.DUPLICATE: {
          throw createError({
            status: 409,
            statusText: createUserResult.error.message,
          });
        }
        case CustomError.codes.STORAGE: {
          throw createError({
            status: 507,
            statusText: createUserResult.error.message,
          });
        }
        case CustomError.codes.RETRY: {
          throw createError({
            status: 503,
            statusText: createUserResult.error.message,
          });
        }
        default: {
          throw createError({
            status: 500,
            statusText: createUserResult.error.message,
          });
        }
      }
    }

    const authenticatedUser = await setAuthenticatedUserSession(
      event,
      createUserResult.data,
    );

    setResponseStatus(event, 201);
    return authenticatedUser;
  },
});
