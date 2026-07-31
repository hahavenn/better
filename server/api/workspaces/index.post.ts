import { createError, defineEventHandler, defineRouteMeta, readBody, setResponseStatus } from "#imports";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";
import WorkspacesService from "~~/server/services/workspaces/index.js";
import WorkspacesHelper from "~~/shared/helpers/workspaces/index.js";

import type { WorkspacesCreateResponse } from "~~/shared/apiResponses/workspaces/create.js";
import type { WorkspacesCreationResult } from "~~/shared/types/workspaces.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

defineRouteMeta({
  openAPI: {
    tags: ["Workspaces"],
    description: "Create workspaces with given data",
    summary: "Create workspaces with given data",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: [
            {
              id: null,
              tempId: "temp_1",
              userId: "uuid v4",
              afterId: null,
              name: "My awesome name",
              description: "My awesome description",
              progressBar: false,
              createdAt: "2026-04-26T15:49:30.472Z",
              updatedAt: "2026-04-26T15:49:30.472Z",
              type: "notes",
              values: [
                {
                  id: null,
                  workspaceId: null,
                  afterId: null,
                  name: "",
                  values: [
                    {
                      id: null,
                      noteId: null,
                      type: "text",
                      value: "My note 1",
                      canBeComplete: false,
                      complete: false,
                    }
                  ]
                }
              ]
            }
          ],
        },
      },
    },
    responses: {
      201: {
        description: "All provided workspaces were created",
        content: {
          "application/json": {
            example: {
              success: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  tempId: "temp_1"
                }
              ],
              failed: []
            }
          }
        }
      },
      207: {
        description: "Some workspaces failed to create, some successfully created",
        content: {
          "application/json": {
            example: {
              success: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  tempId: "temp_1"
                }
              ],
              failed: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5bb",
                  tempId: "temp_2"
                }
              ]
            }
          }
        }
      },
      400: {
        description: "Invalid data for creating workspaces",
        content: {
          "application/json": {
            examples: {
              invalidRequestBody: {
                description: "Occurs when provided data structure is different from expected"
              },

              invalidWorkspace: {
                description: "Occurs when workspace's structure doesn't passed validation",
                value: {
                  id: null,
                  tempId: "temp_1",
                  userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
                  afterId: 1,
                  name: "My awesome name",
                  description: "My awesome description",
                  progressBar: false,
                  createdAt: "2026-04-26T15:49:30.472Z",
                  updatedAt: "2026-04-26T15:49:30.472Z",
                  type: "notes",
                  values: [
                    {
                      id: null,
                      workspaceId: null,
                      afterId: null,
                      name: "",
                      values: [
                        {
                          id: null,
                          noteId: null,
                          type: "text",
                          value: "My note 1",
                          canBeComplete: false,
                          complete: false
                        }
                      ]
                    }
                  ]
                }
              }
            }
          }
        }
      },
      401: {
        description: "Unauthorized",
      },
      403: {
        description: "Forbidden to create. Occurs when userId is different from session's userId. Returns tempId of workspaces that causes error",
        content: {
          "application/json": {
            example: {
              data: "temp_1"
            }
          }
        }
      },
    }
  },
});

export default defineEventHandler({
  async handler(event): Promise<WorkspacesCreateResponse> {
    const userId = await ensureAuth(event)

    const body = await readBody(event)

    // Only array of workspaces is acceptable
    const workspaces = body
    if(!Array.isArray(workspaces)) throw createError({
      status: 400,
      statusText: "Expected data - array of workspaces to create"
    })
    
    // If any of workspaces is invalid - throw error
    const workspacesGroupsToCreate = WorkspacesHelper.groupByType(
      workspaces.map((w) => {
        const validationResult = WorkspacesValidator.toCreate(w)
        if (!validationResult.data) throw createError({
          status: 400,
          statusText: validationResult.error,
          data: w
        })

        // If authorized user is different from workspace.userId - forbidden to create
        if(validationResult.data.userId !== userId) throw createError({
          status: 403,
          statusText: "Forbidden to create",
          data: validationResult.data.tempId
        })
        
        return validationResult.data
      })
    )

    const result: WorkspacesCreationResult = {
      success: [],
      failed: []
    }
    for(const workspaces of Object.values(workspacesGroupsToCreate)) {
      const resultCreate = await WorkspacesService.create(workspaces)

      result.success.push(...resultCreate.success)
      result.failed.push(...resultCreate.failed)
    }

    switch (true) {
      case (result.failed.length > 0): {
        setResponseStatus(event, 207)
        break;
      }
      default: {
        setResponseStatus(event, 201)
        break;
      }
    }
    return result
  }
})