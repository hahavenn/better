import {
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
      "Verify the current password of the authenticated user before a critical action",
    requestBody: {
      content: {
        "application/json": {
          example: {
            password: "current-password",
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
        description: "Password verified",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      403: {
        description: "Current password is incorrect",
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
    summary: "Verify current user password",
    tags: [
      "Users",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<void> {
    const userId = await ensureAuth(event);
    const validation = UsersValidator.verifyPassword(await readBody(event));
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText: validation.error.issues[0]?.message ?? "Invalid password",
      });
    }

    const verificationResult = await UsersService.verifyCurrentPassword(
      userId,
      validation.data.password,
    );
    if (verificationResult.error) {
      const code = verificationResult.error.code;
      let status = 500;
      switch (code) {
        case CustomError.codes.INVALID: {
          status = 403;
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
        statusText: verificationResult.error.message,
      });
    }

    setResponseStatus(event, 204);
  },
});
