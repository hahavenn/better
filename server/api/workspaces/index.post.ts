import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspacesCreationResult } from "~~/shared/types/workspaces/core.js";

import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create workspaces with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              // Workspace
              baseSettings: {
                pinned: false,
              },
              createdAt: "2026-04-26T15:49:30.472Z",
              description: "My awesome description",
              id: null,
              name: "My awesome name",
              settings: {
                defaultExpanded: true,
                deleteNoteValuesWithoutConfirm: false,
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
                  createdAt: null,
                  id: null,
                  name: "My awesome note",
                  updatedAt: null,
                  values: [
                    {
                      // Note value
                      complete: false,
                      createdAt: null,
                      id: null,
                      noteId: null,
                      type: "text",
                      updatedAt: null,
                      value: "My note 1",
                    },
                  ],
                  workspaceId: null,
                },
              ],
            },
          ],
        },
      },
      required: true,
    },
    responses: {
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
        description: "All provided workspaces were created",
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
        description:
          "Some workspaces failed to create, some successfully created",
      },
      400: {
        content: {
          "application/json": {
            examples: {
              invalidRequestBody: {
                description:
                  "Occurs when provided data structure is different from expected",
              },

              invalidWorkspace: {
                description:
                  "Occurs when workspace's structure doesn't passed validation",
                value: {
                  // Workspace
                  baseSettings: 1,
                  createdAt: "2026-04-26T15:49:30.472Z",
                  description: "My awesome description",
                  id: null,
                  name: "My awesome name",
                  settings: {
                    defaultExpanded: true,
                    deleteNoteValuesWithoutConfirm: false,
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
                      createdAt: null,
                      id: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                      name: "My awesome note",
                      updatedAt: null,
                      values: [
                        {
                          // Note value
                          complete: false,
                          createdAt: null,
                          id: "5f4b3c2d-1a9e-4c7b-8f2d-6e3a9b0c1d42",
                          noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
                          type: "text",
                          updatedAt: null,
                          value: "My note 1",
                        },
                      ],
                      workspaceId: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                    },
                  ],
                },
              },
            },
          },
        },
        description: "Invalid data for creating workspaces",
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
          "Forbidden to create. Occurs when userId is different from session's userId. Returns tempId of workspaces that causes error",
      },
      500: {
        description: "Server error when creating workspaces",
      },
    },
    summary: "Create workspaces with given data",
    tags: [
      "Workspaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<WorkspacesCreateResponse> {
    const userId = await ensureAuth(event);

    const body = await readBody(event);

    // Only array of workspaces is acceptable
    const workspaces = body;
    if (!Array.isArray(workspaces)) {
      throw createError({
        status: 400,
        statusText: "Expected data - array of workspaces to create",
      });
    }
    // If any of workspaces is invalid - throw error
    const workspacesGroupsToCreate = WorkspacesHelper.groupByType(
      workspaces.map((w) => {
        const validationResult = WorkspacesValidator.toCreate(w);
        if (!validationResult.data) {
          throw createError({
            data: w,
            status: 400,
            statusText: validationResult.error,
          });
        }

        // If authorized user is different from workspace.userId - forbidden to create
        if (validationResult.data.userId !== userId) {
          throw createError({
            data: validationResult.data.tempId,
            status: 403,
            statusText: "Forbidden to create",
          });
        }

        return validationResult.data;
      }),
    );

    const result: WorkspacesCreationResult = {
      failed: [],
      success: [],
    };
    const results = await Promise.all(
      Object.values(workspacesGroupsToCreate).map((w) =>
        WorkspacesService.create(w),
      ),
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
