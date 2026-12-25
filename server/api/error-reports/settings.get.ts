import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseHeader,
  useRuntimeConfig,
} from "#imports";

import type { ErrorReportSettingsResponse } from "~~/shared/apiResponses/errorReports/settings.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Read the site-wide feedback button default",
    description:
      "Available before sign-in. Returns only the default for feedback controls and client action logging.",
    tags: [
      "Error reports",
    ],
    responses: {
      200: {
        description: "Saved preference or deployment default",
        content: {
          "application/json": {
            example: {
              enabled: false,
            },
          },
        },
      },
      500: {
        description: "Unable to read the setting",
      },
      503: {
        description: "Temporary persistence failure",
      },
      507: {
        description: "Storage exhausted",
      },
    },
  },
});

/**
 * Supply the same feedback preference to anonymous and signed-in visitors.
 *
 * @param event - Public request with deployment runtime configuration
 * @return Effective site default without user or report data
 */
export default defineEventHandler(
  async (event): Promise<ErrorReportSettingsResponse> => {
    setResponseHeader(event, "Cache-Control", "no-store");
    const fallback =
      String(useRuntimeConfig(event).public["actionLoggerEnabled"]) === "true";
    const result = await ErrorReportsService.getSettings(fallback);
    if (result.error) {
      throw createError({
        statusCode: serviceErrorStatus(result.error),
        statusMessage: result.error.message,
      });
    }
    return result.data;
  },
);
