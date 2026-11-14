import { createError, getRouterParam, type H3Event } from "#imports";

import FilesValidator from "~~/shared/validators/files/index.js";

/**
 * Validate a file resource id before access checks.
 *
 * @param event - HTTP event
 *
 * @return Resource UUID
 */
export default function (event: H3Event) {
  const result = FilesValidator.id(getRouterParam(event, "id"));
  if (!result.data) {
    throw createError({
      statusCode: 404,
      statusMessage: "File not found",
    });
  }
  return result.data;
}
