import { createError, defineEventHandler, defineRouteMeta, readBody, setResponseStatus } from "#imports"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js"
import ensureCorrectNoteValueId from "~~/server/guards/ensureCorrectNoteValueId.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureNoteHasNoteValue from "~~/server/guards/ensureNoteHasNoteValue.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js"

import NotesValuesService from "~~/server/services/notesValues/index.js"
import NotesValuesValidator from "~~/shared/validators/notesValues/index.js"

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
        description: "Id of related note",
        schema: { type: "string" },
        example: "uuid4",
        required: true
      },
      {
        name: "noteValueId",
        in: "path",
        description: "Id of noteValue to update",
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

    const noteValueId = await ensureCorrectNoteValueId(event)
    await ensureNoteHasNoteValue(noteValueId, noteId)

    const body = await readBody(event)

    const updateNoteValueDataValidation = NotesValuesValidator.toUpdate(body)
    if(!updateNoteValueDataValidation.data) throw createError({
      status: 400,
      statusText: updateNoteValueDataValidation.error
    })
    const toUpdate = updateNoteValueDataValidation.data

    const updateResult = await NotesValuesService.updateById(noteValueId, toUpdate)
    if(updateResult.error) throw createError({
      status: 500,
      statusText: updateResult.error.message
    })

    setResponseStatus(event, 204)
  }
})