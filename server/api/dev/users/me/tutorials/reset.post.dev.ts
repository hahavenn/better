import { eq } from "drizzle-orm";
import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { DevUsersMeTutorialsResetResponse } from "~~/shared/apiResponses/dev/users/me/tutorials/reset.js";

import { userSettingsTable } from "~~/server/db/schemas/userSettings.js";

import db from "~~/server/db/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

defineRouteMeta({
  openAPI: {
    description:
      "Reset the space-creation and space-type tutorial acknowledgements for the authenticated user",
    responses: {
      200: {
        content: {
          "application/json": {
            example: {
              acknowledgedSpaceCreationTutorial: false,
              acknowledgedSpaceTutorials: [],
            },
          },
        },
        description: "Tutorial acknowledgements were reset",
      },
      401: {
        description: "Session is missing, expired or invalidated",
      },
      500: {
        description: "Failed to reset tutorial acknowledgements",
      },
    },
    summary: "Reset current user tutorial acknowledgements",
    tags: [
      "Dev",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<DevUsersMeTutorialsResetResponse> {
    const userId = await ensureAuth(event);

    try {
      const settings = await db
        .update(userSettingsTable)
        .set({
          acknowledgedSpaceCreationTutorial: false,
          acknowledgedSpaceTutorials: [],
        })
        .where(eq(userSettingsTable.userId, userId))
        .returning({
          acknowledgedSpaceCreationTutorial:
            userSettingsTable.acknowledgedSpaceCreationTutorial,
          acknowledgedSpaceTutorials:
            userSettingsTable.acknowledgedSpaceTutorials,
        })
        .then((rows) => rows[0]);

      if (!settings) {
        throw new Error("User settings not found");
      }

      return settings;
    } catch (error) {
      throw createError({
        status: 500,
        statusText:
          error instanceof Error ? error.message : JSON.stringify(error),
      });
    }
  },
});
