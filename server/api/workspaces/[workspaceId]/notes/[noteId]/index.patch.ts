import { createError, defineEventHandler, defineRouteMeta, readBody, setResponseStatus } from "#imports"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js"

import NotesService from "~~/server/services/notes/index.js"
import NotesValidator from "~~/shared/validators/notes/index.js"

defineRouteMeta({
  openAPI: {
    tags: ["Notes"],
    description: "Update note by provided id and workspaceId",
    summary: "Update note by provided id",
    parameters: [
      {
        name: "workspaceId",
        in: "path",
        description: "Id of related workspace",
        schema: { type: "string" },
        example: "uuid4",
        required: true
      },
      {
        name: "noteId",
        in: "path",
        description: "Id of note to update",
        schema: { type: "string" },
        example: "uuid4",
        required: true
      }
    ],
    responses: {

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

    const body = await readBody(event)

    const updateNoteDataValidation = NotesValidator.toUpdate(noteId, body)
    if(!updateNoteDataValidation.data) throw createError({
      status: 400,
      statusText: updateNoteDataValidation.error
    })
    const toUpdate = updateNoteDataValidation.data

    const updateResult = await NotesService.updateById(noteId, toUpdate)
    if(updateResult.error) throw createError({
      status: 500,
      statusText: updateResult.error.message
    })

    setResponseStatus(event, 204)
  }
})