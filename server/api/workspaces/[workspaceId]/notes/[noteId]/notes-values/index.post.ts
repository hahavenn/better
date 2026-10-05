import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import type { NotesValuesCreateResponse } from "~~/shared/apiResponses/workspaces/values/notes/values/notesValues/create.js";

import CustomError from "~~/shared/helpers/error/customError.js";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesService from "~~/server/services/workspaces/values/notes/index.js";
import NotesValuesService from "~~/server/services/workspaces/values/notes/values/notesValues/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create notes values with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              complete: false,
              createdAt: null,
              id: null,
              noteId: "2c1f7a72-3e42-4e51-9d1a-4b7c0f1c2a31",
              tempId: "temp_1",
              type: "text",
              updatedAt: null,
              value: "My note 1",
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
        description: "All provided notes values were created",
      },
      400: {
        content: {
          "application/json": {
            examples: {
              invalidNoteValue: {
                description:
                  "Occurs when note value's structure doesn't passed validation",
              },
              invalidRequestBody: {
                description:
                  "Occurs when provided data structure is different from expected",
              },
              noteCannotBeComplete: {
                description:
                  "Occurs when note value's 'complete' is true while the related note's 'canBeComplete' is false",
              },
            },
          },
        },
        description: "Invalid data for creating notes values",
      },
      401: {
        description: "Unauthorized",
      },
      404: {
        description:
          "Workspace not found, workspace's userId is different from requester's userId or note doesn't belong to provided workspace",
      },
      500: {
        description: "Fatal error occurred, see logs for details",
      },
      503: {
        description: "Service unavailable, try again later",
      },
    },
    summary: "Create notes values with given data",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event): Promise<NotesValuesCreateResponse> {
    const userId = await ensureAuth(event);

    const workspaceId = ensureCorrectWorkspaceId(event);

    await ensureUserOwnWorkspace(userId, workspaceId);

    const noteId = ensureCorrectNoteId(event);

    await ensureWorkspaceHasNote(noteId, workspaceId);

    // Only array of notes values is acceptable
    const notesValues = await readBody(event);
    if (!Array.isArray(notesValues)) {
      throw createError({
        status: 400,
        statusText: "Expected data - array of notes values to create",
      });
    }
    const validatedNotesValuesResult = notesValues?.map((n: unknown) => {
      const noteValidation = NotesValuesValidator.toCreate(n);
      if (!noteValidation.data) {
        throw createError({
          data: n,
          status: 400,
          statusText: noteValidation.error,
        });
      }

      // Workspace id should be same as provided (from route parameter or etc.)
      if (noteValidation.data.noteId !== noteId) {
        throw createError({
          status: 400,
          statusText: `NoteValue's noteId '${noteValidation.data.noteId}' is different from given '${noteId}'`,
        });
      }

      return noteValidation.data;
    });

    // Note value's 'complete' can only be true when the related note's
    // 'canBeComplete' is true — check it against the parent note
    if (validatedNotesValuesResult.some((v) => v.complete === true)) {
      const noteCanBeComplete = (
        await NotesService.getById(noteId, [
          "canBeComplete",
        ])
      ).data?.canBeComplete;

      if (noteCanBeComplete === false) {
        throw createError({
          status: 400,
          statusText:
            "Note value 'complete' can't be true when note's 'canBeComplete' is false",
        });
      }
    }

    const result = await NotesValuesService.create(
      validatedNotesValuesResult,
      workspaceId,
    );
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
