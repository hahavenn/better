import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { UsersMeUpdateResponse } from "~~/shared/apiResponses/users/me/update.js";

import setAuthenticatedUserSession from "~~/server/utils/session/setAuthenticatedUserSession.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UsersService from "~~/server/services/users/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Change the authenticated user's password and invalidate older sessions",
    requestBody: {
      content: {
        "application/json": {
          example: {
            currentPassword: "current-password",
            password: "new-password",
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
      200: {
        content: {
          "application/json": {
            example: {
              id: "efdac001-68e7-4f92-9340-ea462e65c712",
              username: "hahavenn",
              groups: [],
            },
          },
        },
        description: "Password changed and current session refreshed",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      403: {
        description: "Current password is incorrect",
      },
      409: {
        description:
          "New password matches current password or update conflicted",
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
    summary: "Change password",
    tags: [
      "Users",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersMeUpdateResponse> {
    const userId = await ensureAuth(event);
    const validation = UsersValidator.updatePassword(await readBody(event));
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText:
          validation.error.issues[0]?.message ?? "Invalid password update",
      });
    }

    const updateResult = await UsersService.updatePassword(
      userId,
      validation.data,
    );
    if (updateResult.error) {
      const code = updateResult.error.code;
      let status = 500;
      switch (code) {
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
        statusText: updateResult.error.message,
      });
    }

    return await setAuthenticatedUserSession(event, updateResult.data);
  },
});
