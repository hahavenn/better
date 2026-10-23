import { createError, getRouterParam, type H3Event } from "#imports";

import { API_ROUTER_PARAMETERS } from "~~/server/constants/api.js";

import SpacesValidator from "~~/shared/validators/spaces/index.js";

/**
 * Ensure space id is valid. Otherwise throw 400 error
 */
export default function (event: H3Event) {
  const spaceIdValidation = SpacesValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.SPACES.ID),
  );
  if (!spaceIdValidation.data) {
    throw createError({
      status: 400,
      statusText: spaceIdValidation.error ?? "Invalid space id",
    });
  }
  return spaceIdValidation.data;
}
