import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { User } from "#auth-utils";
import type { UsersAuthLogInResponse } from "~~/shared/apiResponses/users/auth/logIn.js";

import setAuthenticatedUserSession from "~~/server/utils/session/setAuthenticatedUserSession.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import UsersService from "~~/server/services/users/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Authenticate a user from submitted credentials and start a user session",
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
      200: {
        content: {
          "application/json": {
            example: {
              id: "efdac001-68e7-4f92-9340-ea462e65c712",
              username: "hahavenn",
            },
          },
        },
        description: "User authenticated and session started",
      },
      401: {
        description: "Authorization failed. Invalid password",
      },
      404: {
        description: "User with provided username not found",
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
    summary: "Log in user",
    tags: [
      "Auth",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersAuthLogInResponse> {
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

    const findAuthUserFieldsResult = await UsersService.getAuthFields(
      userCredentials.username,
    );
    if (findAuthUserFieldsResult.error?.code === CustomError.codes.NOT_FOUND) {
      throw createError({
        status: 404,
        statusText: findAuthUserFieldsResult.error.message,
      });
    }
    if (findAuthUserFieldsResult.error?.code === CustomError.codes.RETRY) {
      throw createError({
        status: 503,
        statusText: findAuthUserFieldsResult.error.message,
      });
    }
    if (findAuthUserFieldsResult.error?.code === "fatal") {
      throw createError({
        status: 500,
        statusText: findAuthUserFieldsResult.error.message,
      });
    }

    const user = findAuthUserFieldsResult.data;
    if (
      user?.id === undefined ||
      user.username === undefined ||
      user.password === undefined ||
      user.sessionVersion === undefined
    ) {
      throw createError({
        status: 500,
        statusText: "Fatal",
      });
    }

    const passwordCorrectResult = await UsersService.verifyUserPassword(
      user.password,
      userCredentials.password,
    );
    if (passwordCorrectResult.error) {
      throw createError({
        status: 401,
        statusText: passwordCorrectResult.error.message,
      });
    }

    const authenticatedUser: User = {
      id: user.id,
      username: user.username,
    };
    await setAuthenticatedUserSession(event, {
      id: user.id,
      sessionVersion: user.sessionVersion,
      username: user.username,
    });

    return authenticatedUser;
  },
});
