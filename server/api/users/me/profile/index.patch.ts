import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { UsersMeProfileResponse } from "~~/shared/apiResponses/users/me/profile.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ProfileValidator from "~~/shared/validators/profile/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Update own profile",
    description:
      "Replace all editable fields of the authenticated owner's profile atomically; no other user ID is accepted. Email, phone and link values accept arbitrary strings; entries with empty or whitespace-only values are discarded. Entry counts and label lengths remain bounded",
    tags: [
      "Profile",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            about: null,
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
    responses: {
      200: {
        description:
          "Complete saved profile, including explicit nulls and lists",
        content: {
          "application/json": {
            example: {
              about: null,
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
      422: {
        description:
          "Invalid or incomplete profile; unknown fields are rejected",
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
    const validation = ProfileValidator.profile(await readBody(event));
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText: "Invalid profile",
      });
    }
    const result = await UserProfilesService.saveProfile(
      userId,
      validation.data,
    );
    if (result.error) {
      throw createError({
        status: result.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: result.error.message,
      });
    }
    return result.data;
  },
});
