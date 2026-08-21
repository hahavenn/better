import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesCreateResponse } from "~~/shared/apiResponses/notes/create.js";

import NotesValidator from "~~/shared/validators/notes/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";

import NotesService from "~~/server/services/notes/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create notes with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              afterId: null,
              id: null,
              name: "",
              values: [
                {
                  canBeComplete: false,
                  complete: false,
                  id: null,
                  noteId: null,
                  type: "text",
                  value: "My note 1",
                },
              ],
              workspaceId: "",
            },
          ],
        },
      },
      required: true,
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

    const result = await NotesService.create(validatedNotesResult);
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
