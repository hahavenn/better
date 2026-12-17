import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NoteFileUploadsResponse } from "~~/shared/apiResponses/spaces/values/notes/items/files.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NoteFilesValidator from "~~/shared/validators/spaces/values/notes/items/files/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureSpaceHasNote from "~~/server/guards/ensureSpaceHasNote.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import NoteFilesService from "~~/server/services/spaces/values/notes/items/files/index.js";

defineRouteMeta({
  openAPI: {
    summary: "Reserve note attachments or a single attachment replacement",
    description:
      "Reserve ordered attachments or replace one existing attachment. Optional replacement contains itemId and the expected fileId and requires exactly one file. The old attachment remains until verified publication. Upload resources expire seven days after last activity.",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: {
            noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
            spaceId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a32",
            replacement: null,
            files: [
              {
                id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a33",
                name: "photo.jpg",
                mime: "image/jpeg",
                size: 123_456,
              },
            ],
          },
        },
      },
    },
    tags: [
      "Note files",
    ],
    responses: {
      201: {
        description: "Success",
        content: {
          "application/json": {
            example: [
              {
                id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a33",
                mime: "image/jpeg",
                name: "photo.jpg",
                size: 123_456,
                fingerprint: null,
                fileId: null,
                itemId: null,
                noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                replacement: null,
                spaceId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a32",
                createdAt: "2026-11-12T10:00:00.000Z",
                updatedAt: "2026-11-12T10:00:00.000Z",
                offset: 0,
              },
            ],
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
      413: {
        description: "File exceeds the administrative size limit",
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
export default defineEventHandler(
  async (event): Promise<NoteFileUploadsResponse> => {
    const userId = await ensureAuth(event);
    const input = NoteFilesValidator.toCreateUploads(await readBody(event));
    if (!input.data) {
      throw createError({
        statusCode: 400,
        statusMessage: "Invalid upload metadata",
      });
    }
    await ensureUserOwnSpace(userId, input.data.spaceId);
    await ensureSpaceHasNote(input.data.noteId, input.data.spaceId);
    const result = await NoteFilesService.create(userId, input.data);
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
        case CustomError.codes.TOO_LARGE: {
          status = 413;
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
    setResponseStatus(event, 201);
    return result.data;
  },
);
