import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  setResponseHeader,
} from "#imports";

import type { ReportsResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary: "List feedback by status and type in reverse creation order",
    description:
      "Administrators only. List feedback by status and type in reverse creation order.",
    tags: [
      "Admin",
    ],
    parameters: [
      {
        name: "page",
        in: "query",
        required: false,
        schema: {
          type: "integer",
        },
        example: 1,
      },
      {
        name: "status",
        in: "query",
        required: false,
        schema: {
          type: "string",
        },
        example: "new",
      },
      {
        name: "type",
        in: "query",
        required: false,
        schema: {
          type: "string",
        },
        example: "suggestion",
      },
    ],
    responses: {
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              items: [],
              hasMore: false,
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
 * Load an administrator inbox page without retrieving private attachments.
 *
 * @param event - Request with page and optional category and state filters
 * @return Newest matching feedback summaries
 */
export default defineEventHandler(async (event): Promise<ReportsResponse> => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  const input = AdminValidator.reports(getQuery(event));
  if (!input.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Invalid request",
    });
  }
  const result = await ErrorReportsService.list(input.data);
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error),
      statusMessage: result.error.message,
    });
  }
  return result.data;
});
