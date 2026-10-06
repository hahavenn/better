import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { ErrorReportsCreateResponse } from "~~/shared/apiResponses/errorReports/create.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import ErrorReportsValidator from "~~/shared/validators/errorReports/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";

import ErrorReportsService from "~~/server/services/errorReports/index.js";

defineRouteMeta({
  openAPI: {
    description:
      "Create an authenticated user's error report without storing the user's identity. The server validates and serializes the latest client action log.",
    requestBody: {
      content: {
        "application/json": {
          example: {
            actions: [
              {
                baseSettings: '{"pinned":false}',
                createdAt: "2026-10-06T12:34:56.789Z",
                route: "/en",
                settings:
                  '{"progressBar":true,"defaultExpanded":true,"deleteWithoutConfirm":false}',
                target: "workspace.delete",
                workspaceType: "notes",
              },
            ],
            description: "The workspace did not disappear after deletion.",
            route: "/en",
            screen: {
              devicePixelRatio: 1,
              height: 1080,
              width: 1920,
            },
          },
        },
      },
      required: true,
    },
    responses: {
      201: {
        content: {
          "application/json": {
            example: {
              id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
            },
          },
        },
        description: "Error report created",
      },
      400: {
        description: "Invalid request body",
      },
      401: {
        description: "Unauthorized",
      },
      500: {
        description: "Fatal error occurred",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Create an error report",
    tags: [
      "Error reports",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<ErrorReportsCreateResponse> {
    await ensureAuth(event);

    const validation = ErrorReportsValidator.toCreate(await readBody(event));
    if (!validation.data) {
      throw createError({
        status: 400,
        statusText: validation.error,
      });
    }

    const result = await ErrorReportsService.create(validation.data);
    if (result.error) {
      throw createError({
        status: result.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);
    return {
      id: result.data.id,
    };
  },
});
