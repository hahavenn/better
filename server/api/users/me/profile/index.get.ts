import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { UsersMeProfileResponse } from "~~/shared/apiResponses/users/me/profile.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Get own profile",
    description:
      "Read the authenticated owner's profile; no other user ID is accepted",
    tags: [
      "Profile",
    ],
    responses: {
      200: {
        description: "Complete profile, including explicit nulls and lists",
        content: {
          "application/json": {
            example: {
              about: null,
              avatar: null,
              birthDate: null,
              emails: [],
              fullname: null,
              gender: null,
              links: [],
              phones: [],
            },
          },
        },
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      500: {
        description: "Unexpected persistence failure",
      },
      503: {
        description: "Database is busy; retry later",
      },
    },
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersMeProfileResponse> {
    const userId = await ensureAuth(event);
    const result = await UserProfilesService.getProfile(userId);
    if (result.error) {
      throw createError({
        status: result.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: result.error.message,
      });
    }
    return result.data;
  },
});
