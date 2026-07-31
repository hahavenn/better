import { createError, getRouterParam, H3Event } from "#imports";

import WorkspacesValidator from "~~/shared/validators/workspaces/index.js";

import { API_ROUTER_PARAMETERS } from "../constants/api.js";

/**
 * Ensure workspace id is valid. Otherwise throw 400 error
 */
export default async function(
  event: H3Event
) {
  const workspaceIdValidation = WorkspacesValidator.id(
    getRouterParam(event, API_ROUTER_PARAMETERS.WORKSPACES.ID)
  )
  if(!workspaceIdValidation.data) throw createError({
    status: 400,
    statusText: workspaceIdValidation.error ?? "Invalid workspace id"
  })
  return workspaceIdValidation.data
}