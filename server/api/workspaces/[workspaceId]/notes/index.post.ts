import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/create.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create notes with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              afterId: null,
              createdAt: null,
              id: null,
              name: "My awesome note",
              tempId: "temp_1",
              updatedAt: null,
              values: [
                {
                  canBeComplete: false,
                  complete: false,
                  createdAt: null,
                  id: null,
                  noteId: null,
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
      required: true,
    },
    responses: {
      201: {
        content: {
          "application/json": {
            example: {
              success: [
                {
                  id: "9dde9c41-1ace-4534-925f-e18badd7a5ce",
                  tempId: "temp_1",
                },
              ],
            },
          },
        },
        description: "All provided notes were created",
      },
      400: {
        content: {
          "application/json": {
            examples: {
              invalidNote: {
                description:
                  "Occurs when note's structure doesn't passed validation",
              },
              invalidRequestBody: {
                description:
                  "Occurs when provided data structure is different from expected",
              },
            },
          },
        },
        description: "Invalid data for creating notes",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found or workspace's userId is different from requester's userId",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Create notes with given data",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesCreateResponse> {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);

    await ensureUserOwnWorkspace(userId, workspaceId);

    const notes = await readBody(event);
    // Only array of notes is acceptable
    if (!Array.isArray(notes)) {
      throw createError({
        status: 400,
        statusText: "Expected data - array of notes to create",
      });
    }

    const validatedNotesResult = notes?.map((n: unknown) => {
      const noteValidation = NotesValidator.toCreate(n);
      if (!noteValidation.data) {
        throw createError({
          data: n,
          status: 400,
          statusText: noteValidation.error,
        });
      }

      // Workspace id should be same as provided (from route parameter or etc.)
      if (noteValidation.data.workspaceId !== workspaceId) {
        throw createError({
          status: 400,
          statusText: `Note's workspaceId '${noteValidation.data.workspaceId}' is different from given '${workspaceId}'`,
        });
      }
      return noteValidation.data;
    });

    const result = await NotesService.create(validatedNotesResult, workspaceId);
    if ("error" in result) {
      throw createError({
        status: result.error.code === CustomError.codes.RETRY ? 503 : 500,
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);

    return result;
  },
});
