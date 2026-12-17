import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { UsersMeSettingsResponse } from "~~/shared/apiResponses/users/me/settings.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UserSettingsService from "~~/server/services/userSettings/index.js";

defineRouteMeta({
  openAPI: {
    description: "Get application settings for the authenticated user",
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      200: {
        content: {
          "application/json": {
            example: {
              acknowledgedSpaceCreationTutorial: false,
              acknowledgedSpaceTutorials: [],
              animationsDisabled: false,
              dateFormat: "locale",
              infoToastsEnabled: true,
              relativeDatesEnabled: true,
              successToastsEnabled: true,
              themePalette: "neutral",
              timeFormat: "locale",
              timeSecondsEnabled: false,
              timeZone: null,
              uploadsAutoExpandEnabled: true,
              weekStartsOn: "locale",
            },
          },
        },
        description: "Current user settings",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Database is busy, try again later",
      },
    },
    summary: "Get user settings",
    tags: [
      "Users",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersMeSettingsResponse> {
    const userId = await ensureAuth(event);
    const result = await UserSettingsService.getByUserId(userId);
    if (result.error) {
      throw createError({
        status: serviceErrorStatus(result.error),
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
