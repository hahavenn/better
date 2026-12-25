import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseHeader,
} from "#imports";

import type { DeleteReportResponse } from "~~/shared/apiResponses/admin/diagnostics.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAdminPassword from "~~/server/guards/ensureAdminPassword.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary:
      "Delete feedback with the current password and reclaim its originals",
    description:
      "Administrators only. Delete feedback with the current password and reclaim its originals.",
    tags: [
      "Admin",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            id: "eaa605fb-bf3f-4d0a-ad10-e9c716bcb59d",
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
              cleanupPending: false,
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
 * Authorize removal before reclaiming a report and its originals.
 *
 * @param event - Request carrying the report UUID and current password
 * @return Whether original file cleanup still needs reconciliation
 */
export default defineEventHandler(
  async (event): Promise<DeleteReportResponse> => {
    const userId = await ensureAuth(event);
    setResponseHeader(event, "Cache-Control", "private, no-store");
    await ensureAdminAccess(userId);
    const input = AdminValidator.remove(await readBody(event));
    if (!input.success) {
      throw createError({
        statusCode: 422,
        statusMessage: "Invalid request",
      });
    }
    await ensureAdminPassword(userId, input.data.password);
    const result = await ErrorReportsService.remove({
      id: input.data.id,
    });
    if ("error" in result) {
      throw createError({
        statusCode: serviceErrorStatus(result.error),
        statusMessage: result.error.message,
      });
    }
    return result.data;
  },
);
