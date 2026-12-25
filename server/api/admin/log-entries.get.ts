import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  setResponseHeader,
} from "#imports";

import type { LogEntriesResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import LogsService from "~~/server/services/logManagement/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Read all entries from one log file, newest first",
    description:
      "Administrators only. Read all entries from one log file, newest first.",
    tags: [
      "Admin",
    ],
    parameters: [
      {
        name: "category",
        in: "query",
        required: true,
        schema: {
          type: "string",
          enum: [
            "general",
            "database",
            "dev",
          ],
        },
        example: "general",
      },
      {
        name: "file",
        in: "query",
        required: true,
        schema: {
          type: "string",
        },
        example: "2026-12-25.log",
      },
    ],
    responses: {
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              items: [],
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
      404: {
        description: "Resource unavailable",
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
 * Open the selected file only after checking current membership.
 *
 * @param event - Selected category and file name
 * @return All entries in reverse file order
 */
export default defineEventHandler(
  async (event): Promise<LogEntriesResponse> => {
    const userId = await ensureAuth(event);
    setResponseHeader(event, "Cache-Control", "private, no-store");
    await ensureAdminAccess(userId);
    const input = AdminValidator.logFile(getQuery(event));
    if (!input.success) {
      throw createError({
        statusCode: 422,
        statusMessage: "Invalid request",
      });
    }
    const result = await LogsService.read(input.data);
    if (result.error) {
      throw createError({
        statusCode: serviceErrorStatus(result.error, {
          [CustomError.codes.NOT_FOUND]: 404,
        }),
        statusMessage: result.error.message,
      });
    }
    return result.data;
  },
);
