import { createError, defineEventHandler, defineRouteMeta, getQuery, setResponseStatus } from "#imports"

import ensureAuth from "~~/server/guards/ensureAuth.js"

import WorkspacesService from "~~/server/services/workspaces/index.js"

import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js"

import WorkspacesGetQuerySchema from "~~/shared/schemas/workspaces/getQuery.js"

defineRouteMeta({
  openAPI: {
    tags: ["Workspaces"],
    description: "Get list of user's workspaces with filters.<br>Default & main filter - userId from session.<br>",
    summary: "Get list of user's workspaces with filters",
    parameters: [
      { 
        name: "type",
        in: "query",
        description: "Get workspaces with specified type",
        schema: { type: "string" },
        example: "notes"
      }
    ],
    responses: {
      200: {
        description: "Success fetching workspaces",
        content: {
          "application/json": {
            example: {
              workspaces: []
            }
          }
        }
      },
      400: {
        description: "Query parameters doesn't passed validation"
      },
      401: {
        description: "Unauthorized"
      },
      500: {
        description: "Server error when finding workspaces"
      }
    }
  }
})

export default defineEventHandler({
  async handler(event): Promise<WorkspacesGetResponse> {
    const userId = await ensureAuth(event)

    const queryValidation = WorkspacesGetQuerySchema.safeParse(getQuery(event))
    if(!queryValidation.success) throw createError({
      status: 400,
      statusText: queryValidation.error.issues[0]?.message ?? "Invalid query"
    })
    const filters = queryValidation.data

    const resultQuerying = await WorkspacesService.getWithFilters(userId, filters);
    if(resultQuerying.error) throw createError({
      status: 500,
      statusText: resultQuerying.error.message
    })

    setResponseStatus(event, 200);
    return { workspaces: resultQuerying.data }
  }
})