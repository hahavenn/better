import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseHeader,
} from "#imports";

import type { ChangeReportResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Change feedback status if the previous state still matches",
    description:
      "Administrators only. Change feedback status if the previous state still matches.",
    tags: [
      "Admin",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            id: "eaa605fb-bf3f-4d0a-ad10-e9c716bcb59d",
            status: "resolved",
            previous: "new",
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
              status: "resolved",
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
      409: {
        description: "Stale status",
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
 * Apply a status transition only if the previous state still matches.
 *
 * @param event - Request carrying the report UUID and both states
 * @return Persisted status after a successful comparison
 */
export default defineEventHandler(
  async (event): Promise<ChangeReportResponse> => {
    const userId = await ensureAuth(event);
    setResponseHeader(event, "Cache-Control", "private, no-store");
    await ensureAdminAccess(userId);
    const input = AdminValidator.change(await readBody(event));
    if (!input.success) {
      throw createError({
        statusCode: 422,
        statusMessage: "Invalid request",
      });
    }
    const result = await ErrorReportsService.change(input.data);
    if (result.error) {
      throw createError({
        statusCode: serviceErrorStatus(result.error, {
          [CustomError.codes.CONFLICT]: 409,
        }),
        statusMessage: result.error.message,
      });
    }
    return result.data;
  },
);
