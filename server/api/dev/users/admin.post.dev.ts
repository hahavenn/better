import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setHeader,
} from "#imports";

import type { DevAssignAdminResponse } from "~~/shared/apiResponses/dev/users/admin.js";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import validateAdminAssignment from "~~/shared/validators/dev/users/admin.js";

import UsersRepository from "~~/server/repositories/users/index.js";

import UsersService from "~~/server/services/users/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Grant administrator membership in development",
    description:
      "Development-only tooling: select an existing account by exactly one of username or userId. Repeated calls preserve all other memberships. This route is excluded from production and does not require an administrator session.",
    tags: [
      "Dev",
      "Admin",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          examples: {
            username: {
              value: {
                username: "developer",
              },
            },
            uuid: {
              value: {
                userId: "efdac001-68e7-4f92-9340-ea462e65c712",
              },
            },
          },
        },
      },
    },
    responses: {
      200: {
        description: "Administrator membership ensured",
        content: {
          "application/json": {
            example: {
              groupId: USER_GROUP_IDS.ADMIN,
              userId: "efdac001-68e7-4f92-9340-ea462e65c712",
            },
          },
        },
      },
      404: {
        description: "Account does not exist",
      },
      422: {
        description: "Provide exactly one valid username or UUID selector",
      },
      500: {
        description: "Unexpected persistence failure",
      },
      503: {
        description: "Database is busy; try again later",
      },
    },
  },
});

export default defineEventHandler(
  async (event): Promise<DevAssignAdminResponse> => {
    setHeader(event, "Cache-Control", "private, no-store");
    const validation = validateAdminAssignment(await readBody(event));
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText: "Provide exactly one valid username or userId",
      });
    }
    const selector = validation.data;
    let userId: string;
    if ("username" in selector) {
      const user = await UsersRepository.getByUsername(selector.username, [
        "id",
      ]);
      if (user.error) {
        throw createError({
          status:
            user.error.code === CustomError.codes.NOT_FOUND
              ? 404
              : user.error.code === CustomError.codes.RETRY
                ? 503
                : 500,
          statusText:
            user.error.code === CustomError.codes.NOT_FOUND
              ? "User not found"
              : "Unable to find user",
        });
      }
      if (!user.data.id) {
        throw createError({
          status: 500,
          statusText: "Unable to find user",
        });
      }
      userId = user.data.id;
    } else {
      userId = selector.userId;
    }
    const assignment = await UsersService.assignAdminGroup(userId);
    if (assignment.error) {
      throw createError({
        status: assignment.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: "Unable to grant administrator membership",
      });
    }
    if (!assignment.data) {
      throw createError({
        status: 404,
        statusText: "User not found",
      });
    }
    return {
      groupId: USER_GROUP_IDS.ADMIN,
      userId,
    };
  },
);
