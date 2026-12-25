import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseHeader,
} from "#imports";

import type { ProjectResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import projectInfo from "~~/server/services/projectInfo.js";

defineRouteMeta({
  openAPI: {
    summary: "Read build dependencies and runtime versions",
    description:
      "Administrators only. Read build dependencies and runtime versions.",
    tags: [
      "Admin",
    ],

    responses: {
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              version: "0.0.0",
              node: "24.0.0",
              postgres: "17",
              dependencies: [],
              devDependencies: [],
            },
          },
        },
      },
      401: {
        description: "Authentication required",
      },
      403: {
        description: "Administrative access denied",
      },
      500: {
        description: "Operation failed",
      },
      503: {
        description: "Temporary database failure",
      },
      507: {
        description: "Storage exhausted",
      },
    },
  },
});

/**
 * Restrict installed versions and server details to current administrators.
 *
 * @param event - Authenticated project overview request
 * @return Build and runtime versions with private caching disabled
 */
export default defineEventHandler(async (event): Promise<ProjectResponse> => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  const result = await projectInfo();
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error),
      statusMessage: result.error.message,
    });
  }
  return result.data;
});
