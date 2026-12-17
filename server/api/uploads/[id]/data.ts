import { Server } from "@tus/server";
import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  sendWebResponse,
  toWebRequest,
} from "#imports";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import storage from "~~/server/utils/files/storage/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureFileId from "~~/server/guards/ensureFileId.js";

import FilesService from "~~/server/services/files/index.js";
import StorageService from "~~/server/services/storage/index.js";

const TUS_SERVER = new Server({
  path: FILE_ENDPOINTS.UPLOADS,
  datastore: storage.store,
  locker: storage.locker,
  relativeLocation: true,
  getFileIdFromRequest: (request) =>
    new URL(request.url).pathname.split("/").at(-2),
});

defineRouteMeta({
  openAPI: {
    summary: "Transfer a reserved file using tus 1.0",
    description:
      "Authenticated HEAD reads the accepted offset; PATCH streams bytes; OPTIONS advertises tus. Reserve resources through the upload reservation endpoint before transfer. The request body must remain an unparsed stream.",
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
      {
        in: "header",
        name: "Tus-Resumable",
        description: "Protocol version, required for HEAD and PATCH",
        schema: {
          type: "string",
          example: "1.0.0",
        },
      },
      {
        in: "header",
        name: "Upload-Offset",
        description:
          "Server-confirmed starting byte offset, required for PATCH",
        schema: {
          type: "integer",
          example: 0,
        },
      },
    ],
    requestBody: {
      description: "PATCH only: the next streamed original bytes",
      content: {
        "application/offset+octet-stream": {
          schema: {
            type: "string",
            format: "binary",
          },
        },
      },
    },
    tags: [
      "Files",
    ],
    responses: {
      200: {
        description: "Upload offset and tus capabilities",
      },
      204: {
        description: "Bytes accepted",
        headers: {
          "Upload-Offset": {
            description: "Accepted byte offset",
            schema: {
              type: "integer",
              example: 8_388_608,
            },
          },
        },
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description: "Upload not found",
      },
      409: {
        description: "Offset conflict or missing fingerprint",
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
    },
  },
});

export default defineEventHandler(async (event) => {
  const userId = await ensureAuth(event);
  const id = ensureFileId(event);
  const uploadResult = await FilesService.get(userId, id);
  if (uploadResult.error) {
    const code = uploadResult.error.code;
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
      statusMessage: uploadResult.error.message,
    });
  }
  const upload = uploadResult.data;
  if (
    ![
      "PATCH",
      "HEAD",
      "OPTIONS",
    ].includes(event.method)
  ) {
    throw createError({
      statusCode: 405,
      statusMessage: "Method not allowed",
    });
  }
  if (event.method === "PATCH" && !upload.fingerprint) {
    throw createError({
      statusCode: 409,
      statusMessage: "File identity is required",
    });
  }
  const transferred =
    event.method === "PATCH"
      ? await StorageService.write([], () =>
          TUS_SERVER.handleWeb(toWebRequest(event)),
        )
      : {
          data: await TUS_SERVER.handleWeb(toWebRequest(event)),
          error: undefined,
        };
  if (transferred.error) {
    throw createError({
      statusCode: serviceErrorStatus(transferred.error),
      statusMessage: transferred.error.message,
    });
  }
  const response = transferred.data;
  if (event.method === "PATCH" && response.ok) {
    const touchResult = await FilesService.touch(id);
    if (touchResult.error) {
      const code = touchResult.error.code;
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
        statusMessage: touchResult.error.message,
      });
    }
  }
  return sendWebResponse(event, response);
});
