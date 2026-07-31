import { createError, defineEventHandler, defineRouteMeta, readBody, setResponseStatus } from "#imports"

import NotesValidator from "~~/shared/validators/notes/index.js"
import NotesService from "~~/server/services/notes/index.js"

import type { NotesCreateResponse } from "~~/shared/apiResponses/notes/create.js"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"

defineRouteMeta({
  openAPI: {
    tags: ["Notes"],
    description: "Create notes with given data",
    summary: "Create notes with given data",
    requestBody: {
      required: true,
      content: {
        "application/json": {
          example: [
            {
              id: null,
              workspaceId: "",
              afterId: null,
              name: "",
              values: [
                {
                  id: null,
                  noteId: null,
                  type: "text",
                  value: "My note 1",
                  canBeComplete: false,
                  complete: false,
                }
              ]
            }
          ]
        }
      }
    }
  }
})

export default defineEventHandler({
  async handler(event): Promise<NotesCreateResponse> {
    const userId = await ensureAuth(event)

    const workspaceId = await ensureCorrectWorkspaceId(event)

    await ensureUserOwnWorkspace(userId, workspaceId)

    const notes = await readBody(event)
    const validatedNotesResult = notes?.map((n: unknown) => {
      const noteValidation = NotesValidator.toCreate(n)
      if(!noteValidation.data) throw createError({
        status: 400,
        statusText: noteValidation.error,
        data: n
      })

      // Workspace id should be same as provided (from route parameter or etc.)
      if(noteValidation.data.workspaceId !== workspaceId) throw createError({ 
        status: 400,
        statusText: `Note's workspaceId '${noteValidation.data.workspaceId}' is different from given '${workspaceId}'`
      })

      return noteValidation.data
    })

    const result = await NotesService.create(validatedNotesResult)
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