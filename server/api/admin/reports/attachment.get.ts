import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  sendStream,
  setResponseHeader,
} from "#imports";

import { ENCODED_FILENAME_CHARACTERS } from "~~/server/constants/files.js";
import { SAFE_INLINE_MIME } from "~~/shared/constants/inlineMime.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import AdminValidator from "~~/shared/validators/admin/index.js";

import ensureAdminAccess from "~~/server/guards/ensureAdminAccess.js";
import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    summary:
      "Download a private original or preview supported media with preview=1",
    description:
      "Administrators only. Download a private original or preview supported media with preview=1.",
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
      {
        name: "attachmentId",
        in: "query",
        required: true,
        schema: {
          type: "string",
        },
        example: "eaa605fb-bf3f-4d0a-ad10-e9c716bcb59d",
      },
      {
        name: "preview",
        in: "query",
        required: false,
        schema: {
          type: "string",
        },
        example: "1",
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
 * Serve an authorized report original under the inline media policy.
 *
 * @param event - Request pairing a report UUID with an attachment UUID
 * @return Private stream with download as the default disposition
 */
export default defineEventHandler(async (event) => {
  const userId = await ensureAuth(event);
  setResponseHeader(event, "Cache-Control", "private, no-store");
  await ensureAdminAccess(userId);
  const input = AdminValidator.attachment(getQuery(event));
  if (!input.success) {
    throw createError({
      statusCode: 422,
      statusMessage: "Invalid request",
    });
  }
  const result = await ErrorReportsService.attachment(input.data);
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
  const inline =
    input.data.preview === "1" && SAFE_INLINE_MIME.test(result.data.mime);
  setResponseHeader(event, "X-Content-Type-Options", "nosniff");
  setResponseHeader(
    event,
    "Content-Security-Policy",
    "sandbox; default-src 'none'",
  );
  setResponseHeader(
    event,
    "Content-Type",
    inline ? result.data.mime : "application/octet-stream",
  );
  setResponseHeader(
    event,
    "Content-Disposition",
    `${inline ? "inline" : "attachment"}; filename="download"; filename*=UTF-8''${filename}`,
  );
  return sendStream(event, stream);
});
