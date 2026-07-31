import { createError, getRouterParam, H3Event } from "#imports";

import NotesValuesValidator from "~~/shared/validators/notesValues/index.js";

import { API_ROUTER_PARAMETERS } from "../constants/api.js";

/**
 * Ensure noteValue id is valid. Otherwise throw 400 error
 */
export default async function(
  event: H3Event
) {
  const noteValueIdValidation = NotesValuesValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.NOTES_VALUES.ID)
  )
  if(!noteValueIdValidation.data) throw createError({
    status: 400,
    statusText: noteValueIdValidation.error ?? "Invalid noteValue id"
  })
  return noteValueIdValidation.data
}