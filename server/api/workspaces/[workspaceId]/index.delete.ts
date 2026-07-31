import { createError, defineEventHandler, defineRouteMeta, setResponseStatus } from "#imports"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"

import WorkspacesService from "~~/server/services/workspaces/index.js"

defineRouteMeta({
  openAPI: {
    tags: ["Workspaces"],
    description: "Delete workspace by provided id with all related workspace's data",
    summary: "Delete workspace by provided id",
    parameters: [
      {
        name: "workspaceId",
        in: "path",
        description: "Id of workspace to delete",
        schema: { type: "string" },
        example: "uuid4",
        required: true
      }
    ],
    responses: {

    }
  }
})

// @todo swagger docs
export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event)

    const workspaceId = await ensureCorrectWorkspaceId(event)
    await ensureUserOwnWorkspace(userId, workspaceId)

    const workspaceDeleteResult = await WorkspacesService.deleteById(workspaceId)
    if(workspaceDeleteResult.error) throw createError({
      status: 500,
      statusText: workspaceDeleteResult.error.message
    })

    setResponseStatus(event, 200)
  }
})