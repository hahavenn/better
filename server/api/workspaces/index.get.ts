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
      "Get list of user's workspaces with filters.<br>Default & main filter - userId from session.<br>",
    parameters: [
      {
        description: "Get workspaces with specified type",
        example: "notes",
        in: "query",
        name: "type",
        schema: {
          type: "string",
        },
      },
    ],
    responses: {
      200: {
        content: {
          "application/json": {
            example: {
              workspaces: [],
            },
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
