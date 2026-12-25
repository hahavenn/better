import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getHeader,
  getQuery,
  getResponseStatus,
  sendNoContent,
  sendStream,
  setHeader,
  setResponseStatus,
} from "#imports";

import {
  ENCODED_FILENAME_CHARACTERS,
  RANGE_PATTERN,
} from "~~/server/constants/files.js";
import { SAFE_INLINE_MIME } from "~~/shared/constants/inlineMime.js";

import storage from "~~/server/utils/files/storage/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureFileId from "~~/server/guards/ensureFileId.js";

import FilesService from "~~/server/services/files/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Read or download an owned original file",
    description:
      "Streams an original with authenticated GET/HEAD, byte ranges, ETag/If-Range and Content-Disposition. download=1 forces attachment delivery.",
    tags: [
      "Files",
    ],
    parameters: [
      {
        in: "path",
        name: "id",
        required: true,
        description: "Published original UUID",
        schema: {
          type: "string",
          format: "uuid",
        },
      },
      {
        in: "query",
        name: "download",
        schema: {
          type: "string",
          enum: [
            "1",
          ],
        },
        description: "Force download",
      },
      {
        in: "header",
        name: "Range",
        schema: {
          type: "string",
          example: "bytes=0-1023",
        },
        description: "One inclusive byte range or suffix range",
      },
      {
        in: "header",
        name: "If-Range",
        schema: {
          type: "string",
        },
        description: "Original ETag; a mismatch returns the complete original",
      },
      {
        in: "header",
        name: "If-None-Match",
        schema: {
          type: "string",
        },
        description: "Original ETag; an exact match returns 304",
      },
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      200: {
        description: "Original stream",
        content: {
          "application/octet-stream": {
            example: "binary original bytes",
          },
        },
      },
      206: {
        description: "Requested byte range",
      },
      304: {
        description: "Cached original is current",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description: "Original not found",
      },
      416: {
        description: "Unsatisfiable byte range",
      },
      500: {
        description: "Unexpected file operation failure",
      },
      503: {
        description: "Temporary database or consumer failure",
      },
    },
  },
});

/**
 * Serve an owned original with conditional and byte-range delivery.
 *
 * @param event - Authenticated file request
 * @return Original stream or a response without a body
 */
export default defineEventHandler(async (event) => {
  const userId = await ensureAuth(event);
  const id = ensureFileId(event);
  if (
    ![
      "GET",
      "HEAD",
    ].includes(event.method)
  ) {
    throw createError({
      statusCode: 405,
      statusMessage: "Method not allowed",
    });
  }
  const result = await FilesService.getFile(userId, id);
  if (result.error) {
    const code = result.error.code;
    let status = 500;
    switch (code) {
      case CustomError.codes.NOT_FOUND: {
        status = 404;
        break;
      }
      case CustomError.codes.CONFLICT: {
        status = 409;
        break;
      }
      case CustomError.codes.EXPIRED: {
        status = 410;
        break;
      }
      case CustomError.codes.STORAGE: {
        status = 507;
        break;
      }
      case CustomError.codes.RETRY: {
        status = 503;
        break;
      }
      default: {
        break;
      }
    }

    throw createError({
      statusCode: status,
      statusMessage: result.error.message,
    });
  }
  const file = result.data;
  const path = storage.path(id);
  const info = await stat(path).catch(() => null);
  if (!info?.isFile() || info.size !== file.size) {
    throw createError({
      statusCode: 404,
      statusMessage: "Original not found",
    });
  }
  const etag = `"${file.fingerprint}"`;
  const inline =
    getQuery(event)["download"] !== "1" && SAFE_INLINE_MIME.test(file.mime);
  const filename = encodeURIComponent(file.name).replace(
    ENCODED_FILENAME_CHARACTERS,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  setHeader(event, "Accept-Ranges", "bytes");
  setHeader(event, "ETag", etag);
  setHeader(event, "Cache-Control", "private, no-cache");
  setHeader(event, "X-Content-Type-Options", "nosniff");
  setHeader(event, "Content-Security-Policy", "sandbox; default-src 'none'");
  setHeader(
    event,
    "Content-Type",
    SAFE_INLINE_MIME.test(file.mime) ? file.mime : "application/octet-stream",
  );
  setHeader(
    event,
    "Content-Disposition",
    `${inline ? "inline" : "attachment"}; filename="download"; filename*=UTF-8''${filename}`,
  );
  if (getHeader(event, "if-none-match") === etag) {
    setResponseStatus(event, 304);
    return;
  }
  let start = 0;
  let end = Math.max(0, file.size - 1);
  const range = getHeader(event, "range");
  const ifRange = getHeader(event, "if-range");
  if (range && (!ifRange || ifRange === etag)) {
    const match = RANGE_PATTERN.exec(range);
    const first = match?.[1];
    const last = match?.[2];
    if (!(first || last) || file.size === 0) {
      setHeader(event, "Content-Range", `bytes */${file.size}`);
      throw createError({
        statusCode: 416,
        statusMessage: "Invalid byte range",
      });
    }
    start = first ? Number(first) : Math.max(0, file.size - Number(last));
    end = first && last ? Math.min(Number(last), file.size - 1) : file.size - 1;
    if (
      !(Number.isSafeInteger(start) && Number.isSafeInteger(end)) ||
      start > end ||
      start >= file.size
    ) {
      setHeader(event, "Content-Range", `bytes */${file.size}`);
      throw createError({
        statusCode: 416,
        statusMessage: "Invalid byte range",
      });
    }
    setResponseStatus(event, 206);
    setHeader(event, "Content-Range", `bytes ${start}-${end}/${file.size}`);
  }
  setHeader(event, "Content-Length", file.size === 0 ? 0 : end - start + 1);
  if (event.method === "HEAD" || file.size === 0) {
    return sendNoContent(event, getResponseStatus(event));
  }
  const stream = createReadStream(path, {
    start,
    end,
  });
  event.node.res.once("close", () => stream.destroy());
  return sendStream(event, stream);
});
