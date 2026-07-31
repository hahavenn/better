import { createError, defineEventHandler, defineRouteMeta, readBody, setResponseStatus } from "#imports"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js"

import NotesValuesService from "~~/server/services/notesValues/index.js"
import NotesValuesValidator from "~~/shared/validators/notesValues/index.js"

defineRouteMeta({
  openAPI: {
    tags: ["Notes"],
    description: "Create notes values with given data",
    summary: "Create notes values with given data",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: [
            {
              id: null,
              noteId: "uuidv4",
              type: "text",
              value: "My note 1",
              canBeComplete: false,
              complete: false,
            }
          ]
        }
      }
    }
  }
})

export default defineEventHandler({
  async handler(event) {
    const userId = await ensureAuth(event)

    const workspaceId = await ensureCorrectWorkspaceId(event)
    
    await ensureUserOwnWorkspace(userId, workspaceId)

    const noteId = await ensureCorrectNoteId(event)

    await ensureWorkspaceHasNote(noteId, workspaceId)

    // Only array of notes values is acceptable
    const notesValues = await readBody(event)
    const validatedNotesValuesResult = notesValues?.map((n: unknown) => {
      const noteValidation = NotesValuesValidator.toCreate(n)
      if(!noteValidation.data) throw createError({
        status: 400,
        statusText: noteValidation.error,
        data: n
      })

      // Workspace id should be same as provided (from route parameter or etc.)
      if(noteValidation.data.noteId !== noteId) throw createError({ 
        status: 400,
        statusText: `NoteValue's noteId '${noteValidation.data.noteId}' is different from given '${noteId}'`
      })

      return noteValidation.data
    })

    const result = await NotesValuesService.create(validatedNotesValuesResult)
    switch (true) {
      case (result.failed.length > 0): {
        setResponseStatus(event, 207)
        break;
      }
      default: {
        setResponseStatus(event, 201)
        break;
      }
    }
    return result
  }
})