import { createError, getRouterParam, type H3Event } from "#imports";

import { API_ROUTER_PARAMETERS } from "~~/server/constants/api.js";

import NotesValidator from "~~/shared/validators/workspaces/values/notes/index.js";

/**
 * Ensure that noteId is correct. Otherwise throw 400 error
 */
export default function (event: H3Event) {
  const noteIdValidation = NotesValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.NOTES.ID),
  );
  if (!noteIdValidation.data) {
    throw createError({
      status: 400,
      statusText: noteIdValidation.error ?? "Invalid noteId",
    });
  }
  return noteIdValidation.data;
}
