import { createError, getRouterParam, type H3Event } from "#imports";

import { API_ROUTER_PARAMETERS } from "~~/server/constants/api.js";

import NotesValuesValidator from "~~/shared/validators/workspaces/values/notes/values/notesValues/index.js";

/**
 * Ensure noteValue id is valid. Otherwise throw 400 error
 */
export default function (event: H3Event) {
  const noteValueIdValidation = NotesValuesValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.NOTES_VALUES.ID),
  );
  if (!noteValueIdValidation.data) {
    throw createError({
      status: 400,
      statusText: noteValueIdValidation.error ?? "Invalid noteValue id",
    });
  }
  return noteValueIdValidation.data;
}
