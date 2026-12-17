import { createError, defineEventHandler, defineRouteMeta } from "#imports";

import type { NoteFileUploadsResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import NoteFilesService from "~~/server/services/spaces/values/notes/items/files/index.js";

defineRouteMeta({
  openAPI: {
    summary: "List unfinished file uploads",
    description:
      "List unfinished attachments and replacements for the authenticated owner, including current destinations and replacement identities for recovery. Upload resources expire seven days after last activity.",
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
            example: [],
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
export default defineEventHandler(
  async (event): Promise<NoteFileUploadsResponse> => {
    const userId = await ensureAuth(event);
    const result = await NoteFilesService.list(userId);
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
