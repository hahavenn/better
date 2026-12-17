import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import FilesValidator from "~~/shared/validators/files/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureFileId from "~~/server/guards/ensureFileId.js";

import FilesService from "~~/server/services/files/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Bind or verify an upload content fingerprint",
    description:
      "Bind or verify an upload content fingerprint for the authenticated owner. Upload resources expire seven days after last activity.",
    parameters: [
      {
        in: "path",
        name: "id",
        required: true,
        description: "Reserved upload UUID",
        schema: {
          type: "string",
          format: "uuid",
        },
      },
    ],
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            fingerprint:
              "0000000000000000000000000000000000000000000000000000000000000000",
          },
        },
      },
    },
    tags: [
      "Files",
    ],
    responses: {
      204: {
        description: "Fingerprint accepted; no response body",
      },
      400: {
        description: "Invalid input",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description: "Resource not found",
      },
      409: {
        description: "File mismatch or incomplete transfer",
      },
      410: {
        description: "Upload expired",
      },
      507: {
        description:
          "File quota, disk reserve, unavailable capacity inspection or database disk exhaustion; automatic retries are disabled",
      },
      500: {
        description: "Unexpected file operation failure",
      },
      503: {
        description: "Temporary database failure",
      },
    },
  },
});
export default defineEventHandler(async (event) => {
  const userId = await ensureAuth(event);
  const id = ensureFileId(event);
  const input = FilesValidator.fingerprint(await readBody(event));
  if (!input.data) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid file fingerprint",
    });
  }
  const result = await FilesService.setFingerprint(
    userId,
    id,
    input.data.fingerprint,
  );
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
  setResponseStatus(event, 204);
});
