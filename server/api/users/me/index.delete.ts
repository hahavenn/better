import {
  clearUserSession,
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UsersService from "~~/server/services/users/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Permanently delete the authenticated user and all data owned by the account after verifying current credentials",
    requestBody: {
      content: {
        "application/json": {
          example: {
            password: "current-password",
            username: "current-username",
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
      204: {
        description: "Account deleted and current session cleared",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      403: {
        description: "Current username or password is incorrect",
      },
      409: {
        description: "Credentials changed while deletion was in progress",
      },
      422: {
        description: "Invalid request body",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Database is busy, try again later",
      },
    },
    summary: "Delete current account",
    tags: [
      "Users",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<void> {
    const userId = await ensureAuth(event);
    const validation = UsersValidator.credentials(await readBody(event));
    if (validation.error) {
      throw createError({
        status: 422,
        statusText: validation.error.message,
      });
    }

    const deletionResult = await UsersService.deleteAccount(
      userId,
      validation.data,
    );
    if (deletionResult.error) {
      let status = 500;
      switch (deletionResult.error.code) {
        case CustomError.codes.INVALID: {
          status = 403;
          break;
        }
        case CustomError.codes.CONFLICT: {
          status = 409;
          break;
        }
        case CustomError.codes.STORAGE: {
          status = 507;
          break;
        }
        case CustomError.codes.RETRY: {
          status = 503;
          break;
        }
        default: {
          break;
        }
      }

      throw createError({
        status,
        statusText: deletionResult.error.message,
      });
    }

    await clearUserSession(event);
    setResponseStatus(event, 204);
  },
});
