import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  sendStream,
  setResponseHeader,
} from "#imports";

import { ENCODED_FILENAME_CHARACTERS } from "~~/server/constants/files.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import LogsService from "~~/server/services/logManagement/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Download a current or rotated server log",
    description:
      "Administrators only. Download a current or rotated server log.",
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
          "application/octet-stream": {
            schema: {
              type: "string",
              format: "binary",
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
 * Stream the selected private log with a fixed upper read boundary.
 *
 * @param event - Administrative request with a validated category and basename
 * @return Download stream released when the response closes
 */
export default defineEventHandler(async (event) => {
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
  const result = await LogsService.download(input.data);
  if (result.error) {
    throw createError({
      statusCode: serviceErrorStatus(result.error, {
        [CustomError.codes.NOT_FOUND]: 404,
      }),
      statusMessage: result.error.message,
    });
  }
  const { name, stream } = result.data;
  event.node.res.once("close", () => stream.destroy());
  const filename = encodeURIComponent(name).replace(
    ENCODED_FILENAME_CHARACTERS,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );

  setResponseHeader(event, "X-Content-Type-Options", "nosniff");
  setResponseHeader(
    event,
    "Content-Security-Policy",
    "sandbox; default-src 'none'",
  );
  setResponseHeader(event, "Content-Type", "application/octet-stream");
  setResponseHeader(
    event,
    "Content-Disposition",
    `attachment; filename="download"; filename*=UTF-8''${filename}`,
  );
  return sendStream(event, stream);
});
