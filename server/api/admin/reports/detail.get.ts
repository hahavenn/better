import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  setResponseHeader,
} from "#imports";

import type { ReportDetails } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary:
      "Read feedback including screen diagnostics, actions and private attachment metadata",
    description:
      "Administrators only. Read feedback including screen diagnostics, actions and private attachment metadata.",
    tags: [
      "Admin",
    ],
    parameters: [
      {
        name: "id",
        in: "query",
        required: true,
        schema: {
          type: "string",
        },
        example: "eaa605fb-bf3f-4d0a-ad10-e9c716bcb59d",
      },
    ],
    responses: {
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              id: "eaa605fb-bf3f-4d0a-ad10-e9c716bcb59d",
              description: "Feedback",
              route: "/",
              type: "error",
              status: "new",
              createdAt: "2026-01-01T00:00:00.000Z",
              screenWidth: 800,
              screenHeight: 600,
              devicePixelRatio: 1,
              actions: [],
              attachments: [],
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
 * Load private diagnostics for one administrator-selected report.
 *
 * @param event - Request carrying a report UUID
 * @return Feedback text, diagnostics and attachment metadata
 */
export default defineEventHandler(async (event): Promise<ReportDetails> => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  const input = AdminValidator.report(getQuery(event));
  if (!input.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Invalid request",
    });
  }
  const result = await ErrorReportsService.detail(input.data);
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error, {
        [CustomError.codes.NOT_FOUND]: 404,
      }),
      statusMessage: result.error.message,
    });
  }
  return result.data;
});
