import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { SpacesCreateResponse } from "~~/shared/apiResponses/spaces/create.js";
import type { SpacesCreationResult } from "~~/shared/types/spaces/core.js";

import { SENSITIVE_CREATION } from "~~/shared/constants/spaces/creationPolicy.js";

import SpacesHelper from "~~/shared/helpers/spaces/index.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import SpacesService from "~~/server/services/spaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Create spaces with given data. Password spaces require deleteRequiresPassword, null settings and a unique cryptoContextId. For master protection send only the client envelope and key fingerprint.",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              id: null,
              type: "passwords",
              name: null,
              description: null,
              userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              createdAt: null,
              updatedAt: null,
              baseSettings: {
                deleteRequiresPassword: true,
                pinned: false,
              },
              settings: null,
              values: {
                cryptoContextId: "8ba1c4ff-b17a-423f-afc6-3973a9ad3319",
                mode: "server",
                envelope: null,
                fingerprint: null,
              },
            },
            {
              // Space
              baseSettings: {
                deleteRequiresPassword: false,
                pinned: false,
              },
              createdAt: "2026-04-26T15:49:30.472Z",
              description: "My awesome description",
              id: null,
              name: "My awesome name",
              settings: {
                defaultExpanded: true,
                deleteNoteItemsWithoutConfirm: false,
                deleteNotesWithoutConfirm: false,
                progressBar: false,
              },
              tempId: "temp_1",
              type: "notes",
              updatedAt: "2026-04-26T15:49:30.472Z",
              userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              values: [
                {
                  // Note
                  afterId: null,
                  canBeComplete: false,
                  palette: null,
                  createdAt: null,
                  id: null,
                  name: "My awesome note",
                  updatedAt: null,
                  values: [
                    {
                      // Note item
                      complete: false,
                      createdAt: null,
                      id: null,
                      noteId: null,
                      type: "text",
                      updatedAt: null,
                      value: "My note 1",
                    },
                  ],
                  spaceId: null,
                },
              ],
            },
          ],
        },
      },
      required: true,
    },
    responses: {
      507: {
        description:
          "Storage capacity exhausted; do not automatically retry writes",
      },
      201: {
        content: {
          "application/json": {
            example: {
              failed: [],
              success: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  tempId: "temp_1",
                },
              ],
            },
          },
        },
        description: "All provided spaces were created",
      },
      207: {
        content: {
          "application/json": {
            example: {
              failed: [
                {
                  reason: "Try again later",
                  tempId: "temp_2",
                },
              ],
              success: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  tempId: "temp_1",
                },
              ],
            },
          },
        },
        description: "Some spaces failed to create, some successfully created",
      },
      400: {
        content: {
          "application/json": {
            examples: {
              invalidRequestBody: {
                description:
                  "Occurs when provided data structure is different from expected",
              },

              invalidSpace: {
                description:
                  "Occurs when space's structure doesn't passed validation",
                value: {
                  // Space
                  baseSettings: 1,
                  createdAt: "2026-04-26T15:49:30.472Z",
                  description: "My awesome description",
                  id: null,
                  name: "My awesome name",
                  settings: {
                    defaultExpanded: true,
                    deleteNoteItemsWithoutConfirm: false,
                    deleteNotesWithoutConfirm: false,
                    progressBar: false,
                  },
                  tempId: "temp_1",
                  type: "notes",
                  updatedAt: "2026-04-26T15:49:30.472Z",
                  userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
                  values: [
                    {
                      // Note
                      afterId: null,
                      canBeComplete: false,
                      palette: null,
                      createdAt: null,
                      id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                      name: "My awesome note",
                      updatedAt: null,
                      values: [
                        {
                          // Note item
                          complete: false,
                          createdAt: null,
                          id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                          noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                          type: "text",
                          updatedAt: null,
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
        description: "Invalid data for creating spaces",
      },
      401: {
        description: "Unauthorized",
      },
      403: {
        content: {
          "application/json": {
            example: {
              data: "temp_1",
            },
          },
        },
        description:
          "Forbidden to create. Occurs when userId is different from session's userId. Returns tempId of spaces that causes error",
      },
      500: {
        description: "Server error when creating spaces",
      },
    },
    summary: "Create spaces with given data",
    tags: [
      "Spaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<SpacesCreateResponse> {
    const userId = await ensureAuth(event);

    const body = await readBody(event);

    // Only array of spaces is acceptable
    const spaces = body;
    if (!Array.isArray(spaces)) {
      throw createError({
        status: 400,
        statusText: "Expected data - array of spaces to create",
      });
    }
    // If any of spaces is invalid - throw error
    const spacesGroupsToCreate = SpacesHelper.groupByType(
      spaces.map((w) => {
        const validationResult = SpacesValidator.toCreate(w);
        if (!validationResult.data) {
          const type = SpacesHelper.getType(w);
          throw createError({
            status: 400,
            statusText:
              type && SENSITIVE_CREATION[type]
                ? "Invalid space data"
                : validationResult.error,
          });
        }

        // If authorized user is different from space.userId - forbidden to create
        if (validationResult.data.userId !== userId) {
          throw createError({
            data: SENSITIVE_CREATION[validationResult.data.type]
              ? null
              : validationResult.data.tempId,
            status: 403,
            statusText: "Forbidden to create",
          });
        }

        return validationResult.data;
      }),
    );

    const result: SpacesCreationResult = {
      failed: [],
      success: [],
    };
    const results = await Promise.all(
      Object.values(spacesGroupsToCreate).map((w) => SpacesService.create(w)),
    );
    result.success = results.flatMap((r) => r.success);
    result.failed = results.flatMap((r) => r.failed);

    switch (true) {
      case result.failed.length > 0: {
        setResponseStatus(event, 207);
        break;
      }
      default: {
        setResponseStatus(event, 201);
        break;
      }
    }
    return result;
  },
});
