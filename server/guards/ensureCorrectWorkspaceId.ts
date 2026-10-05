import { createError, getRouterParam, type H3Event } from "#imports";

import { API_ROUTER_PARAMETERS } from "~~/server/constants/api.js";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

/**
 * Ensure workspace id is valid. Otherwise throw 400 error
 */
export default function (event: H3Event) {
  const workspaceIdValidation = WorkspacesValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.WORKSPACES.ID),
  );
  if (!workspaceIdValidation.data) {
    throw createError({
      status: 400,
      statusText: workspaceIdValidation.error ?? "Invalid workspace id",
    });
  }
  return workspaceIdValidation.data;
}
