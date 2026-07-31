import { createError, defineEventHandler, defineRouteMeta, setResponseStatus } from "#imports"

import WorkspacesService from "~~/server/services/workspaces/index.js"

import type { WorkspacesGetFullResponse } from "~~/shared/apiResponses/workspaces/getFull.js"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"

defineRouteMeta({
  openAPI: {
    tags: ["Workspaces"],
    description: "Get full info about workspace by provided id",
    summary: "Get full info about workspace",
    parameters: [
      {
        name: "workspaceId",
        in: "path",
        description: "Id of workspace to get",
        schema: { type: "string" },
        example: "uuid4",
        required: true
      }
    ],
    responses: {
      200: {
        description: "Success fetching workspaces",
        content: {
          "application/json": {
            example: {
              example: "Return full workspace data object with values"
            }
          }
        }
      },
      400: {
        description: "Invalid workspace id"
      },
      401: {
        description: "Unauthorized"
      },
      404: {
        description: "Workspace not found or workspace's userId is different from requester's userId"
      },
      500: {
        description: "Server error when finding workspace"
      }
    }
  }
})

export default defineEventHandler({
  async handler(event): Promise<WorkspacesGetFullResponse> {    
    const userId = await ensureAuth(event)

    const workspaceId = await ensureCorrectWorkspaceId(event)
    await ensureUserOwnWorkspace(userId, workspaceId)

    const getWorkspaceResult = await WorkspacesService.getFullById(workspaceId)
    if(getWorkspaceResult.error) throw createError({
      status: 500,
      statusText: getWorkspaceResult.error.message
    })

    setResponseStatus(event, 200);
    return getWorkspaceResult.data
  }
})