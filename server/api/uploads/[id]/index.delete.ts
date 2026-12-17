import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureFileId from "~~/server/guards/ensureFileId.js";

import FilesService from "~~/server/services/files/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Cancel an unfinished file upload",
    description:
      "Cancel an unfinished file upload for the authenticated owner. Upload resources expire seven days after last activity.",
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
    tags: [
      "Files",
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      204: {
        description: "Unfinished upload removed; no response body",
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
  const result = await FilesService.cancel(userId, ensureFileId(event));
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
