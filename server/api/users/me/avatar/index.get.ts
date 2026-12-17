import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setHeader,
} from "#imports";

import type { UsersMeAvatarResponse } from "~~/shared/apiResponses/users/me/avatar.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UserProfilesService from "~~/server/services/userProfiles/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Read own avatar metadata",
    description:
      "Returns only the current private avatar version, or null. No personal profile fields or other owner IDs are accepted.",
    tags: [
      "Profile",
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      200: {
        description: "Current photo metadata",
        content: {
          "application/json": {
            examples: {
              empty: {
                value: {
                  avatar: null,
                },
              },
              photo: {
                value: {
                  avatar: {
                    id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                    height: 512,
                    size: 100_000,
                    width: 512,
                  },
                },
              },
            },
          },
        },
      },
      401: {
        description: "Missing or invalid session",
      },
      500: {
        description: "Unexpected persistence failure",
      },
      503: {
        description: "Temporary database failure",
      },
    },
  },
});

export default defineEventHandler(
  async (event): Promise<UsersMeAvatarResponse> => {
    const userId = await ensureAuth(event);
    setHeader(event, "Cache-Control", "private, no-store");
    const result = await UserProfilesService.getAvatar(userId);
    if (result.error) {
      throw createError({
        status: serviceErrorStatus(result.error),
        statusText: result.error.message,
      });
    }
    return {
      avatar: result.data,
    };
  },
);
