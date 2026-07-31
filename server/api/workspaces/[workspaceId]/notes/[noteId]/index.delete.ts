import { createError, defineEventHandler, defineRouteMeta, setResponseStatus } from "#imports"

import ensureAuth from "~~/server/guards/ensureAuth.js"
import ensureCorrectNoteId from "~~/server/guards/ensureCorrectNoteId.js"
import ensureCorrectWorkspaceId from "~~/server/guards/ensureCorrectWorkspaceId.js"
import ensureUserOwnWorkspace from "~~/server/guards/ensureUserOwnWorkspace.js"
import ensureWorkspaceHasNote from "~~/server/guards/ensureWorkspaceHasNote.js"

import NotesService from "~~/server/services/notes/index.js"

defineRouteMeta({
  openAPI: {
    tags: ["Notes"],
    description: "Delete note by provided id and workspaceId with all related note's data",
    summary: "Delete note by provided id",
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
        description: "Id of note to delete",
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

    const noteDeleteResult = await NotesService.deleteById(noteId)
    if(noteDeleteResult.error) throw createError({
      status: 500,
      statusText: noteDeleteResult.error.message
    })

    setResponseStatus(event, 200)
  }
})