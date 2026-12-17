import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
} from "#imports";

import type { UsersMeSettingsResponse } from "~~/shared/apiResponses/users/me/settings.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import UsersValidator from "~~/shared/validators/users/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import UserSettingsService from "~~/server/services/userSettings/index.js";

defineRouteMeta({
  openAPI: {
    description: "Update application settings for the authenticated user",
    requestBody: {
      content: {
        "application/json": {
          example: {
            acknowledgedSpaceCreationTutorial: true,
            acknowledgedSpaceTutorials: [
              "notes",
            ],
            dateFormat: "locale",
            infoToastsEnabled: false,
            relativeDatesEnabled: true,
            successToastsEnabled: false,
            themePalette: "forest",
            timeFormat: "locale",
            timeSecondsEnabled: false,
            timeZone: null,
            uploadsAutoExpandEnabled: true,
            weekStartsOn: "locale",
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
              acknowledgedSpaceCreationTutorial: true,
              acknowledgedSpaceTutorials: [
                "notes",
              ],
              animationsDisabled: false,
              dateFormat: "locale",
              infoToastsEnabled: false,
              relativeDatesEnabled: true,
              successToastsEnabled: false,
              themePalette: "forest",
              timeFormat: "locale",
              timeSecondsEnabled: false,
              timeZone: null,
              uploadsAutoExpandEnabled: true,
              weekStartsOn: "locale",
            },
          },
        },
        description: "Updated user settings",
      },
      401: {
        description: "Session is missing, expired or invalidated",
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
    summary: "Update user settings",
    tags: [
      "Users",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<UsersMeSettingsResponse> {
    const userId = await ensureAuth(event);
    const validation = UsersValidator.settingsUpdate(await readBody(event));
    if (!validation.success) {
      throw createError({
        status: 422,
        statusText:
          validation.error.issues[0]?.message ?? "Invalid settings update",
      });
    }

    const result = await UserSettingsService.updateByUserId(
      userId,
      validation.data,
    );
    if (result.error) {
      throw createError({
        status: serviceErrorStatus(result.error),
        statusText: result.error.message,
      });
    }

    return result.data;
  },
});
