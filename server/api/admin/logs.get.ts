import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseHeader,
} from "#imports";

import type { LogsResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import LogsService from "~~/server/services/logManagement/index.js";

defineRouteMeta({
  openAPI: {
    summary: "List file metadata across log categories",
    description:
      "Administrators only. List file metadata across log categories.",
    tags: [
      "Admin",
    ],
    responses: {
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              files: [],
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
 * Read only log metadata after checking current membership.
 *
 * @param event - Administrative inventory request
 * @return File names, categories, byte sizes and modification times
 */
export default defineEventHandler(async (event): Promise<LogsResponse> => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  const result = await LogsService.list();
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error),
      statusMessage: result.error.message,
    });
  }
  return result.data;
});
