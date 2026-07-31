import { createError, defineEventHandler, defineRouteMeta, readBody, setResponseStatus, setUserSession } from "#imports";

import type { UsersAuthRegisterResponse } from "~~/shared/apiResponses/users/auth/register.js";

import UsersService from "~~/server/services/users/index.js";
import UsersValidator from "~~/shared/validators/users/index.js";

import CustomError from "~~/shared/helpers/error/customError.js";

defineRouteMeta({
  openAPI: {
    tags: ["Auth"],
    description:
      "Register user by user credentials and set access&refresh jwt's",
    summary: "Register user",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            username: "hahavenn",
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
              username: "hahavenn",
            },
          },
        },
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
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersAuthRegisterResponse> {
    const userCredentialsValidateResult = UsersValidator.credentials(await readBody(event));
    if (!userCredentialsValidateResult.data) throw createError({
      status: 422,
      statusText: userCredentialsValidateResult.error
    })

    const userCredentials = userCredentialsValidateResult.data;

    const createUserResult = await UsersService.createUser(userCredentials)
    if(createUserResult.error) switch (createUserResult.error.code) {
      case CustomError.codes.DUPLICATE: {
        throw createError({
          status: 409,
          statusText: createUserResult.error.message
        })
      }
      default: {
        throw createError({
          status: 500,
          statusText: createUserResult.error.message
        })
      }
    }

    const authenticatedUser = UsersService.buildAuthenticatedUserEntity(createUserResult.data)
    await setUserSession(event, {
      user: authenticatedUser
    })

    setResponseStatus(event, 201);
    return authenticatedUser;
  },
});
