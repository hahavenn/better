import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseHeader,
} from "#imports";

import type { ErrorReportSettingsResponse } from "~~/shared/apiResponses/errorReports/settings.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Set the site-wide feedback button default",
    description:
      "Administrators only. Save the default for the feedback control and client action logging. Existing reports and server logs are unaffected.",
    tags: [
      "Admin",
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            enabled: true,
          },
        },
      },
    },
    responses: {
      200: {
        description: "Saved feedback preference",
        content: {
          "application/json": {
            example: {
              enabled: true,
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
 * Change the public default after verifying administrator membership.
 *
 * @param event - Request carrying the desired boolean value
 * @return Persisted default for immediate use by the administrator
 */
export default defineEventHandler(
  async (event): Promise<ErrorReportSettingsResponse> => {
    const userId = await ensureAuth(event);
    setResponseHeader(event, "Cache-Control", "private, no-store");
    await ensureAdminAccess(userId);
    const input = AdminValidator.reportSettings(await readBody(event));
    if (!input.success) {
      throw createError({
        statusCode: 422,
        statusMessage: "Invalid request",
      });
    }
    const result = await ErrorReportsService.updateSettings(input.data);
    if (result.error) {
      throw createError({
        statusCode: serviceErrorStatus(result.error),
        statusMessage: result.error.message,
      });
    }
    return result.data;
  },
);
