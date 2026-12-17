import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { NoteFileUploadFinishedResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureFileId from "~~/server/guards/ensureFileId.js";

import NoteFilesService from "~~/server/services/spaces/values/notes/items/files/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Verify and publish a completely uploaded file exactly once",
    description:
      "Verify and publish a complete original exactly once. Ordinary uploads create an item; replacements atomically update the existing item's file and derived type after checking the expected original. Captions, completion and ordering are preserved. Upload resources expire seven days after last activity.",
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
      "Note files",
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      200: {
        description: "Success",
        content: {
          "application/json": {
            example: {
              itemId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a33",
              noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              spaceId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a32",
            },
          },
        },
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
        description:
          "File mismatch, incomplete transfer or replacement conflict",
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
export default defineEventHandler(
  async (event): Promise<NoteFileUploadFinishedResponse> => {
    const userId = await ensureAuth(event);
    const result = await NoteFilesService.finish(userId, ensureFileId(event));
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
    return result.data;
  },
);
