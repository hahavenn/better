import { createError, getRouterParam, type H3Event } from "#imports";

import { API_ROUTER_PARAMETERS } from "~~/server/constants/api.js";

import NoteItemsValidator from "~~/shared/validators/spaces/values/notes/items/noteItems/index.js";

/**
 * Ensure note item id is valid. Otherwise throw 400 error
 */
export default function (event: H3Event) {
  const noteItemIdValidation = NoteItemsValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.NOTE_ITEMS.ID),
  );
  if (!noteItemIdValidation.data) {
    throw createError({
      status: 400,
      statusText: noteItemIdValidation.error ?? "Invalid note item id",
    });
  }
  return noteItemIdValidation.data;
}
