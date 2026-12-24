import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  setResponseStatus,
} from "#imports";

import type { SpacesGetFullResponse } from "~~/shared/apiResponses/spaces/getFull.js";

import serviceErrorStatus from "~~/server/utils/errors/serviceErrorStatus.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectSpaceId from "~~/server/guards/ensureCorrectSpaceId.js";
import ensureUserOwnSpace from "~~/server/guards/ensureUserOwnSpace.js";

import SpacesService from "~~/server/services/spaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Get full info about space by provided id. Password spaces return only a summary, without credentials or key envelopes.",
    parameters: [
      {
        description: "Id of space to get",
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
      200: {
        content: {
          "application/json": {
            examples: {
              passwords: {
                value: {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  type: "passwords",
                  name: null,
                  description: null,
                  userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
                  archivedAt: null,
                  createdAt: "2026-04-26T15:49:30.472Z",
                  updatedAt: "2026-04-26T15:49:30.472Z",
                  baseSettings: {
                    deleteRequiresPassword: true,
                    pinned: false,
                  },
                  settings: null,
                  values: {
                    count: 0,
                    mode: "master",
                    generation: 1,
                    wrappingRevision: 1,
                    contentRevision: 1,
                  },
                },
              },
              notes: {
                value: {
                  baseSettings: {
                    deleteRequiresPassword: false,
                    pinned: false,
                  },
                  archivedAt: null,
                  createdAt: "2026-04-26T15:49:30.472Z",
                  description: "My awesome description",
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  name: "My awesome name",
                  settings: {
                    defaultExpanded: true,
                    deleteNoteItemsWithoutConfirm: false,
                    deleteNotesWithoutConfirm: false,
                    progressBar: false,
                  },
                  type: "notes",
                  updatedAt: "2026-04-26T15:49:30.472Z",
                  userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
                  values: [
                    {
                      afterId: null,
                      canBeComplete: false,
                      palette: null,
                      id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                      name: "My awesome note",
                      values: [
                        {
                          complete: false,
                          id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                          noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                          type: "text",
                          value: "My note 1",
                        },
                      ],
                      spaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                    },
                  ],
                },
              },
            },
          },
        },
        description: "Success fetching spaces",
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
      500: {
        description: "Server error when finding space",
      },
      503: {
        description:
          "Temporary database conflict, try again later (SQLSTATE 40001 or 40P01)",
      },
    },
    summary: "Get full info about space",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<SpacesGetFullResponse> {
    const userId = await ensureAuth(event);

    const spaceId = ensureCorrectSpaceId(event);
    await ensureUserOwnSpace(userId, spaceId);

    const getSpaceResult = await SpacesService.getFullById(spaceId);
    if (getSpaceResult.error) {
      throw createError({
        status: serviceErrorStatus(getSpaceResult.error),
        statusText: getSpaceResult.error.message,
      });
    }

    setResponseStatus(event, 200);
    return getSpaceResult.data;
  },
});
