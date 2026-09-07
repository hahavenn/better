import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  getQuery,
  setResponseStatus,
} from "#imports";

import type { WorkspacesGetResponse } from "~~/shared/apiResponses/workspaces/get.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import WorkspacesGetQuerySchema from "~~/shared/schemas/workspaces/getQuery.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import WorkspacesService from "~~/server/services/workspaces/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Get list of user's workspaces with filters.<br>Main filter - userId from session.",
    parameters: [
      {
        description: "Get workspaces with specified type",
        example: "notes",
        in: "query",
        name: "type",
        required: false,
        schema: {
          enum: [
            "notes",
          ],
          type: "string",
        },
      },
    ],
    responses: {
      200: {
        content: {
          "application/json": {
            example: [
              {
                afterId: null,
                createdAt: "2026-04-26T15:49:30.472Z",
                description: "My awesome description",
                id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                name: "My awesome name",
                settings: {
                  progressBar: false,
                },
                type: "notes",
                updatedAt: "2026-04-26T15:49:30.472Z",
                userId: "ff1135d7-dad2-4e79-a960-c2271b094b0e",
              },
            ],
          },
        },
        description: "Success fetching workspaces",
      },
      400: {
        description: "Query parameters doesn't passed validation",
      },
      401: {
        description: "Unauthorized",
      },
      500: {
        description: "Server error when finding workspaces",
      },
      503: {
        description:
          "Database is busy, try again later. Occurs when database is locked (SQLITE_BUSY)",
      },
    },
    summary: "Get list of user's workspaces with filters",
    tags: [
      "Workspaces",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<WorkspacesGetResponse> {
    const userId = await ensureAuth(event);

    const queryValidation = WorkspacesGetQuerySchema.safeParse(getQuery(event));
    if (!queryValidation.success) {
      throw createError({
        status: 400,
        statusText: queryValidation.error.issues[0]?.message ?? "Invalid query",
      });
    }
    const filters = queryValidation.data;

    const resultQuerying = await WorkspacesService.getWithFilters(
      userId,
      filters,
    );
    if (resultQuerying.error) {
      throw createError({
        status:
          resultQuerying.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: resultQuerying.error.message,
      });
    }

    setResponseStatus(event, 200);
    return resultQuerying.data;
  },
});
