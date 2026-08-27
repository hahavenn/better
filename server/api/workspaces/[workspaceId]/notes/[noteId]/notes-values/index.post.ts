import {
  createError,
  defineEventHandler,
  defineRouteMeta,
  readBody,
  setResponseStatus,
} from "#imports";

import NotesValuesValidator from "~~/shared/validators/notesValues/index.js";

import ensureAuth from "~~/server/guards/ensureAuth.js";
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js";
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js";
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js";
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js";

import NotesValuesService from "~~/server/services/notesValues/index.js";

defineRouteMeta({
  openAPI: {
    description: "Create notes values with given data",
    requestBody: {
      content: {
        "application/json": {
          example: [
            {
              canBeComplete: false,
              complete: false,
              id: null,
              noteId: "uuidv4",
              type: "text",
              value: "My note 1",
            },
          ],
        },
      },
      required: true,
    },
    summary: "Create notes values with given data",
    tags: [
      "Notes",
    ],
  },
});

export default defineEventHandler({
  async handler(event) {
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

    const result = await NotesValuesService.create(validatedNotesValuesResult);
    if (result.error) {
      throw createError({
        status: 500,
        statusText: result.error.message,
      });
    }

    setResponseStatus(event, 201);
  },
});
