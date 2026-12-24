import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { SpacesDuplicateResponse } from "~~/shared/apiResponses/spaces/duplicate.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import SpacesService from "~~/server/services/spaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Duplicate a space when its type supports duplication. The copy keeps its name, description and deletion protection; its registered adapter prepares type-specific settings and content. IDs and timestamps are regenerated, and the copy is never pinned. Unsupported types return 422 without creating a copy.",
    parameters: [
      {
        description: "Id of space to duplicate",
        example: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
        in: "path",
        name: "spaceId",
        required: true,
        schema: {
          format: "uuid",
          type: "string",
        },
      },
    ],
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      201: {
        content: {
          "application/json": {
            example: {
              baseSettings: {
                deleteRequiresPassword: false,
                pinned: false,
              },
              archivedAt: null,
              createdAt: "2026-09-28T12:00:00.000Z",
              description: "My awesome description",
              id: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
              name: "My awesome name",
              settings: {
                defaultExpanded: true,
                deleteNoteItemsWithoutConfirm: false,
                deleteNotesWithoutConfirm: false,
                progressBar: false,
              },
              type: "notes",
              updatedAt: "2026-09-28T12:00:00.000Z",
              userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              values: [
                {
                  afterId: null,
                  canBeComplete: true,
                  palette: null,
                  createdAt: "2026-09-28T12:00:00.000Z",
                  id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                  name: "My awesome note",
                  updatedAt: "2026-09-28T12:00:00.000Z",
                  items: [
                    {
                      complete: true,
                      createdAt: "2026-09-28T12:00:00.000Z",
                      id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                      noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                      file: null,
                      fileId: null,
                      type: "text",
                      updatedAt: "2026-09-28T12:00:00.000Z",
                      value: "My note item",
                    },
                  ],
                  spaceId: "8a1c2e3f-4b5d-6e7f-8a9b-0c1d2e3f4a5b",
                },
              ],
            },
          },
        },
        description: "Created duplicate of the space with its type-owned data",
      },
      400: {
        description: "Invalid space id",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Space not found or space's userId is different from requester's userId",
      },
      422: {
        description: "This space type does not support duplication",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Duplicate space by provided id",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<SpacesDuplicateResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);

    const spaceDuplicateResult = await SpacesService.duplicate(spaceId);
    if (spaceDuplicateResult.error) {
      throw createError({
        status:
          spaceDuplicateResult.error.code === CustomError.codes.UNSUPPORTED
            ? 422
            : serviceErrorStatus(spaceDuplicateResult.error),
        statusText: spaceDuplicateResult.error.message,
      });
    }

    setResponseStatus(event, 201);

    return spaceDuplicateResult.data;
  },
});
