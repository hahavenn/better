import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseHeader,
} from "#imports";

import type { ClearLogsResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAdminPassword from "~~/server/guards/ensureAdminPassword.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import LogsService from "~~/server/services/logManagement/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Clear a file, a category or all logs",
    description:
      "Verify the current administrator password. A null file clears a category. Explicit nulls for both category and file clear all categories.",
    tags: [
      "Admin",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            category: "general",
            file: "2026-12-25.log",
            password: "current-password",
          },
        },
      },
    },
    responses: {
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              removed: 1,
              failed: 0,
            },
          },
        },
      },
      401: {
        description: "Authentication required",
      },
      403: {
        description: "Access or password rejected",
      },
      422: {
        description: "Invalid request",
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
 * Verify the current password before clearing the explicit log selection.
 *
 * @param event - Administrative request carrying the selection and password
 * @return Counts of removed files and individual removal failures
 */
export default defineEventHandler(async (event): Promise<ClearLogsResponse> => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  const input = AdminValidator.clear(await readBody(event));
  if (!input.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Invalid request",
    });
  }
  await ensureAdminPassword(userId, input.data.password);
  const result = await LogsService.clear({
    category: input.data.category,
    file: input.data.file,
  });
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error),
      statusMessage: result.error.message,
    });
  }
  return result.data;
});
